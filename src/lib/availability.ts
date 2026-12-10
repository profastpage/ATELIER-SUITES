import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

/** El cliente transaccional de Prisma (dentro de $transaction) */
export type Tx = Prisma.TransactionClient;

/**
 * LÓGICA DE DISPONIBILIDAD REAL (sin mocks).
 *
 * Cada tipo de suite tiene `units` unidades físicas (inventario real).
 * Una suite TIENE unidades disponibles si:
 *   count(reservas PENDING/CONFIRMED que solapan el rango) < units
 *   — y ninguna unidad está bloqueada por mantenimiento (InventoryBlock).
 *
 * Solape clásico de intervalos: existing.checkIn < requestedCheckOut
 *                            && existing.checkOut > requestedCheckIn
 */
export async function findAvailableSuites(opts: {
  checkIn: Date;
  checkOut: Date;
  guests: number;
}) {
  const { checkIn, checkOut, guests } = opts;
  const suites = await prisma.suite.findMany({
    where: {
      active: true,
      capacity: { gte: guests },
      NOT: {
        blocks: {
          some: { startAt: { lt: checkOut }, endAt: { gt: checkIn } },
        },
      },
    },
    include: {
      reservations: {
        where: {
          status: { in: ["PENDING", "CONFIRMED"] },
          checkIn: { lt: checkOut },
          checkOut: { gt: checkIn },
        },
        select: { id: true },
      },
    },
    orderBy: { basePrice: "desc" },
  });

  // Solo suites con unidades libres (reservas solapadas < units)
  return suites.filter((s) => s.reservations.length < Math.max(1, s.units));
}

/**
 * Verifica que la suite concreta sigue con unidades libres.
 * Se ejecuta DENTRO de la transacción de creación de la reserva
 * (anti doble-reserva en el checkout).
 */
export async function assertSuiteAvailable(
  tx: Tx,
  suiteId: string,
  checkIn: Date,
  checkOut: Date,
) {
  const [suite, blocked, overlapping] = await Promise.all([
    tx.suite.findUnique({ where: { id: suiteId }, select: { units: true } }),
    tx.inventoryBlock.findFirst({
      where: { suiteId, startAt: { lt: checkOut }, endAt: { gt: checkIn } },
    }),
    tx.reservation.findMany({
      where: {
        suiteId,
        status: { in: ["PENDING", "CONFIRMED"] },
        checkIn: { lt: checkOut },
        checkOut: { gt: checkIn },
      },
      select: { id: true },
    }),
  ]);
  const units = Math.max(1, suite?.units ?? 1);
  if (blocked || overlapping.length >= units) throw new SOLD_OUT();
}

export class SOLD_OUT extends Error {
  constructor() {
    super("SOLD_OUT");
  }
}
