import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/reservations — feed de reservas en tiempo real para el panel.
 * Protegido con ADMIN_TOKEN (Bearer). En producción, sustituir por sesión
 * administrativa real (Auth.js / Clerk / etc).
 */
function denied(req: NextRequest) {
  const token = process.env.ADMIN_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "ADMIN_TOKEN no configurado" }, { status: 503 });
  }
  if (req.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  return null;
}

export async function GET(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;

  const reservations = await prisma.reservation.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      suite: { select: { name: true } },
      extras: { select: { name: true, quantity: true } },
    },
  });

  const [occupancyNext30, subscribers] = await Promise.all([
    prisma.reservation.count({
      where: { status: { in: ["CONFIRMED", "PENDING"] }, checkIn: { gte: new Date() } },
    }),
    prisma.pushSubscription.count(),
  ]);

  return NextResponse.json({ reservations, occupancyNext30, pushSubscribers: subscribers });
}

/** PATCH /api/admin/reservations — cambia el estado de una reserva */
export async function PATCH(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;
  const { id, status } = await req.json().catch(() => ({}));
  if (!id || !["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].includes(status)) {
    return NextResponse.json({ error: "id y status válidos son obligatorios" }, { status: 400 });
  }
  const updated = await prisma.reservation.update({ where: { id }, data: { status } });
  return NextResponse.json({ ok: true, reservation: { id: updated.id, status: updated.status } });
}
