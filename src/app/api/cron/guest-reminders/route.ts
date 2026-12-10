import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPushToAll } from "@/lib/push";

/**
 * GET /api/cron/guest-reminders
 * Envío AUTOMÁTICO de "Tu check-in está listo" a las llegadas de hoy.
 * Protegido con CRON_SECRET. Configurado en vercel.json (09:00 diario).
 */
export async function GET(req: NextRequest) {
  const expected = process.env.CRON_SECRET ?? process.env.ADMIN_TOKEN;
  // Sin secreto configurado, el endpoint queda cerrado (nunca abierto).
  if (!expected) {
    return NextResponse.json({ error: "CRON_SECRET no configurado" }, { status: 503 });
  }
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  if (secret !== expected) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start.getTime() + 86_400_000);

  const arrivals = await prisma.reservation.findMany({
    where: {
      status: "CONFIRMED",
      checkIn: { gte: start, lt: end },
    },
    include: { suite: { select: { name: true } } },
  });

  let sent = 0;
  const skipped: string[] = [];

  for (const res of arrivals) {
    // Deduplicación: no repetir si ya se avisó a esta reserva
    const already = await prisma.notificationLog.findFirst({
      where: { reservationId: res.id, channel: "PUSH", status: "SENT" },
    });
    if (already) {
      skipped.push(res.reference);
      continue;
    }

    try {
      const result = await sendPushToAll(
        {
          title: "Tu check-in está listo",
          body: `${res.suite.name}: le esperamos hoy a partir de las 14:00. Ref. ${res.reference.toUpperCase()}.`,
          url: `/booking/confirmation?ref=${res.reference}`,
          tag: `checkin-${res.id}`,
        },
        res.guestEmail,
        res.id,
      );
      if (result.sent > 0) sent++;
      else skipped.push(res.reference);
    } catch {
      skipped.push(res.reference);
    }
  }

  return NextResponse.json({ ok: true, arrivals: arrivals.length, sent, skipped });
}
