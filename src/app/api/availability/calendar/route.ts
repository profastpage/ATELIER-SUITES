import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability/calendar[?suiteId=xxx]
 * Devuelve los próximos 30 días con las unidades libres cada día.
 * - Sin suiteId: unidades libres de TODO el hotel (suma de todas las suites).
 * - Con suiteId: unidades libres de ESA suite (respetando Suite.units).
 * El cliente pinta el calendario en tiempo real con esta respuesta.
 */
export async function GET(req: NextRequest) {
  const suiteId = req.nextUrl.searchParams.get("suiteId");
  const suites = await prisma.suite.findMany({
    where: { active: true, ...(suiteId ? { id: suiteId } : {}) },
    select: { id: true, units: true },
  });

  const reservations = await prisma.reservation.findMany({
    where: {
      status: { in: ["PENDING", "CONFIRMED"] },
      checkOut: { gt: new Date() },
      checkIn: { lt: new Date(Date.now() + 30 * 86_400_000) },
      ...(suiteId ? { suiteId } : {}),
    },
    select: { suiteId: true, checkIn: true, checkOut: true },
  });

  const blocks = await prisma.inventoryBlock.findMany({
    where: { endAt: { gt: new Date() }, startAt: { lt: new Date(Date.now() + 30 * 86_400_000) } },
    select: { suiteId: true, startAt: true, endAt: true },
  });

  const spans = [
    ...reservations.map((r) => ({ suite: r.suiteId, s: r.checkIn, e: r.checkOut })),
    ...blocks.map((b) => ({ suite: b.suiteId, s: b.startAt, e: b.endAt })),
  ];

  const slots = [];
  // Días en UTC midnight: consistente con las reservas (guardadas como UTC midnight)
  const start = new Date();
  const startUtc = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());

  for (let i = 0; i < 30; i++) {
    const day = new Date(startUtc + i * 86_400_000);
    const dayEnd = new Date(startUtc + (i + 1) * 86_400_000);

    // Unidades libres por suite: units - reservas solapadas (bloqueo → 0)
    let available = 0;
    for (const s of suites) {
      const overlapping = spans.filter((sp) => sp.suite === s.id && sp.s < dayEnd && sp.e > day).length;
      available += Math.max(0, Math.max(1, s.units) - overlapping);
    }

    slots.push({
      date: day.toISOString().slice(0, 10),
      available,
      total: suites.reduce((sum, s) => sum + Math.max(1, s.units), 0),
    });
  }

  return NextResponse.json({ totalUnits: suites.reduce((sum, s) => sum + Math.max(1, s.units), 0), slots });
}
