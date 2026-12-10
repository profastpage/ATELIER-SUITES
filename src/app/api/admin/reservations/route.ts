import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-auth";
import { sendStatusEmail } from "@/lib/mailer";
import { sendPushToAll } from "@/lib/push";

/**
 * GET /api/admin/reservations — feed de reservas en tiempo real para el panel.
 * Protegido con sesión del panel (cookie httpOnly) o Bearer ADMIN_TOKEN.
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
  const existing = await prisma.reservation.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });

  const updated = await prisma.reservation.update({ where: { id }, data: { status } });

  // ── Acciones reales según el nuevo estado (fire-and-forget, nunca bloquea el panel) ──
  // CANCELLED → libera las fechas automáticamente (availability ignora CANCELLED/COMPLETED)
  //             y avisa al huésped por email + push.
  // CONFIRMED (desde PENDING) → re-envía el paquete de confirmación (email + push).
  if (existing.status !== status && (status === "CANCELLED" || (status === "CONFIRMED" && existing.status === "PENDING"))) {
    const full = await prisma.reservation.findUnique({
      where: { id },
      include: {
        suite: { select: { name: true, slug: true } },
        extras: { select: { name: true, quantity: true, unitPrice: true } },
      },
    });
    if (full) {
      const payload = {
        reference: full.reference,
        guestName: full.guestName,
        suiteName: full.suite.name,
        checkIn: full.checkIn,
        checkOut: full.checkOut,
        guests: full.guests,
        total: full.total,
        currency: full.currency,
        extras: full.extras,
      };
      void Promise.allSettled([
        sendStatusEmail(full.guestEmail, payload, status as "CONFIRMED" | "CANCELLED", full.id, "es"),
        sendPushToAll(
          status === "CANCELLED"
            ? {
                title: "Reserva cancelada · Atelier Suites",
                body: `Ref. ${full.reference.toUpperCase()}. Las fechas quedan libres. Lamentamos que no pueda ser esta vez.`,
                url: "/",
                tag: `reservation-${full.reference}`,
              }
            : {
                title: "Reserva confirmada · Atelier Suites",
                body: `Ref. ${full.reference.toUpperCase()} · ${full.suite.name}. ¡Le esperamos!`,
                url: `/booking/confirmation?ref=${full.reference}`,
                tag: `reservation-${full.reference}`,
              },
          full.guestEmail,
          full.id,
        ),
        // Copia interna al hotel sobre el cambio de estado
        (async () => {
          const to = process.env.RESERVATIONS_EMAIL;
          if (!to) return;
          const { deliverEmail } = await import("@/lib/mailer");
          const label = status === "CANCELLED" ? "CANCELADA" : status === "CONFIRMED" ? "CONFIRMADA" : status;
          const subject = `[RESERVA ${label}] ${full.reference.toUpperCase()} · ${full.suite.name}`;
          const html = `<div style="background:#0c0f14;color:#e8e3d9;font-family:Helvetica,Arial,sans-serif;padding:32px;max-width:640px">
            <p style="letter-spacing:0.35em;font-size:11px;color:#b39159;margin:0">ATELIER SUITES · PANEL</p>
            <h1 style="font-family:Georgia,serif;font-weight:400;font-size:24px">Reserva ${full.reference.toUpperCase()} → ${label}</h1>
            <p style="color:#a9a39a;font-size:14px">Estado anterior: ${existing.status} → nuevo estado: ${status}.<br>
            ${full.suite.name} · ${full.guestName} · ${full.checkIn.toISOString().slice(0, 10)} → ${full.checkOut.toISOString().slice(0, 10)}</p>
          </div>`;
          await deliverEmail(to, subject, html, full.id);
        })(),
      ]).catch(() => undefined);
    }
  }

  return NextResponse.json({ ok: true, reservation: { id: updated.id, status: updated.status } });
}
