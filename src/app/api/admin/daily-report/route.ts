import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/daily-report — reporte de la jornada para el panel:
 * llegadas de hoy, salidas de hoy, huéspedes en casa, ingreso del día,
 * habitaciones por limpiar y comisiones estimadas del mes.
 * Protegido con sesión del panel o Bearer ADMIN_TOKEN.
 */
function denied(req: NextRequest) {
  if (isAdminRequest(req)) return null;
  const token = process.env.ADMIN_TOKEN;
  if (!token && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "ADMIN_TOKEN no configurado" }, { status: 503 });
  }
  return NextResponse.json({ error: "No autorizado" }, { status: 401 });
}

export async function GET(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;

  const now = new Date();
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayEnd = new Date(todayStart.getTime() + 86_400_000);
  const active = { status: { in: ["PENDING", "CONFIRMED"] } };

  const [arrivals, departures, inHouse, monthReservations, dirtyRooms] = await Promise.all([
    prisma.reservation.count({ where: { ...active, checkIn: { gte: todayStart, lt: todayEnd } } }),
    prisma.reservation.count({ where: { ...active, checkOut: { gte: todayStart, lt: todayEnd } } }),
    prisma.reservation.count({
      where: { ...active, checkIn: { lt: todayEnd }, checkOut: { gt: todayStart } },
    }),
    prisma.reservation.findMany({
      where: {
        status: { in: ["CONFIRMED", "COMPLETED"] },
        createdAt: { gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) },
      },
      select: { roomTotal: true, total: true },
    }),
    prisma.roomStatus.count({ where: { status: "DIRTY" } }),
  ]);

  // Ingresos del mes: suma de los totales de las reservas confirmadas/completadas del mes
  const revenueThisMonth = monthReservations.reduce((sum, r) => sum + r.total, 0);

  // Comisiones estimadas del mes: max(S/ 10, 10% del alojamiento) por reserva
  const revenueToday = await prisma.reservation.aggregate({
    where: { ...active, checkIn: { gte: todayStart, lt: todayEnd } },
    _sum: { total: true },
  });
  const commissions = monthReservations.reduce(
    (sum, r) => sum + Math.max(1000, Math.round(r.roomTotal * 0.1)),
    0,
  );

  return NextResponse.json({
    arrivals,
    departures,
    inHouse,
    revenueToday: revenueToday._sum.total ?? 0,
    revenueThisMonth,
    roomsToClean: dirtyRooms,
    commissionsThisMonth: commissions,
    reservationsThisMonth: monthReservations.length,
  });
}
