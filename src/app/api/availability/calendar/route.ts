import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability/calendar
 * Devuelve los próximos 30 días con el nº de suites libres cada día.
 * El cliente pinta el calendario en tiempo real con esta respuesta.
 */
export async function GET() {
  const totalSuites = await prisma.suite.count({ where: { active: true } });

  const reservations = await prisma.reservation.findMany({
    where: {
      status: { in: ["PENDING", "CONFIRMED"] },
      checkOut: { gt: new Date() },
      checkIn: { lt: new Date(Date.now() + 30 * 86_400_000) },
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
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  for (let i = 0; i < 30; i++) {
    const day = new Date(start.getTime() + i * 86_400_000);
    const dayEnd = new Date(day.getTime() + 86_400_000);

    // Suites distintas ocupadas ese día (no nº de reservas)
    const occupied = new Set(
      spans.filter((r) => r.s < dayEnd && r.e > day).map((r) => r.suite),
    ).size;

    slots.push({
      date: day.toISOString().slice(0, 10),
      available: Math.max(0, totalSuites - occupied),
    });
  }

  return NextResponse.json({ totalSuites, slots });
}
