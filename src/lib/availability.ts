import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

/** El cliente transaccional de Prisma (dentro de $transaction) */
export type Tx = Prisma.TransactionClient;

/**
 * LÓGICA DE DISPONIBILIDAD REAL (sin mocks).
 *
 * Una suite NO está disponible si existe:
 *   a) una reserva en estado PENDING o CONFIRMED cuyo rango
 *      [checkIn, checkOut) solape con el rango solicitado, o
 *   b) un bloqueo de inventario (InventoryBlock) que solape.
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

  return prisma.suite.findMany({
    where: {
      active: true,
      capacity: { gte: guests },
      NOT: {
        OR: [
          {
            reservations: {
              some: {
                status: { in: ["PENDING", "CONFIRMED"] },
                checkIn: { lt: checkOut },
                checkOut: { gt: checkIn },
              },
            },
          },
          {
            blocks: {
              some: { startAt: { lt: checkOut }, endAt: { gt: checkIn } },
            },
          },
        ],
      },
    },
    orderBy: { basePrice: "desc" },
  });
}

/**
 * Verifica que una suite concreta sigue libre.
 * Se ejecuta DENTRO de la transacción de creación de la reserva
 * (anti doble-reserva en el checkout).
 */
export async function assertSuiteAvailable(
  tx: Tx,
  suiteId: string,
  checkIn: Date,
  checkOut: Date,
) {
  const [booked, blocked] = await Promise.all([
    tx.reservation.findFirst({
      where: {
        suiteId,
        status: { in: ["PENDING", "CONFIRMED"] },
        checkIn: { lt: checkOut },
        checkOut: { gt: checkIn },
      },
    }),
    tx.inventoryBlock.findFirst({
      where: { suiteId, startAt: { lt: checkOut }, endAt: { gt: checkIn } },
    }),
  ]);
  if (booked || blocked) throw new SOLD_OUT();
}

export class SOLD_OUT extends Error {
  constructor() {
    super("SOLD_OUT");
  }
}
