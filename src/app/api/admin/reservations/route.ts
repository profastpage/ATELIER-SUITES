import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-auth";
import { sendStatusEmail } from "@/lib/mailer";
import { sendPushToAll } from "@/lib/push";
import { assertSuiteAvailable, SOLD_OUT } from "@/lib/availability";
import { generateReference } from "@/lib/reference";
import { createLoyaltyCoupon } from "@/lib/loyalty";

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

/** POST /api/admin/reservations — registra un walk-in (huésped sin reserva previa) */
export async function POST(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;
  const { suiteId, guestName, guestPhone, guests = 1, nights = 1, total } = await req.json().catch(() => ({}));
  if (!suiteId || !guestName || guestName.trim().length < 2) {
    return NextResponse.json({ error: "suiteId y guestName son obligatorios" }, { status: 400 });
  }
  const suite = await prisma.suite.findUnique({ where: { id: suiteId } });
  if (!suite || !suite.active) return NextResponse.json({ error: "Suite no encontrada" }, { status: 404 });

  const n = Math.max(1, Number(nights) || 1);
  const g = Math.max(1, Number(guests) || 1);
  // Hoy (UTC midnight) → checkOut según noches
  const now = new Date();
  const checkIn = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const checkOut = new Date(checkIn.getTime() + n * 86_400_000);
  const roomTotal = suite.basePrice * n;
  const finalTotal = Number.isInteger(Number(total)) && Number(total) > 0 ? Number(total) : roomTotal;

  try {
    const created = await prisma.$transaction(async (tx) => {
      await assertSuiteAvailable(tx, suite.id, checkIn, checkOut);
      return tx.reservation.create({
        data: {
          reference: generateReference(),
          suiteId: suite.id,
          guestName: guestName.trim(),
          guestEmail: `walkin-${Date.now()}@registro.interno`,
          guestPhone: guestPhone || "",
          checkIn,
          checkOut,
          guests: g,
          nights: n,
          roomTotal,
          extrasTotal: 0,
          total: finalTotal,
          currency: suite.currency,
          status: "CONFIRMED",
        },
      });
    });
    return NextResponse.json({ ok: true, reservation: { id: created.id, reference: created.reference } }, { status: 201 });
  } catch (err) {
    if (err instanceof SOLD_OUT) {
      return NextResponse.json({ error: "Esa suite ya está ocupada hoy" }, { status: 409 });
    }
    throw err;
  }
}

/** PATCH /api/admin/reservations — cambia estado o registra check-in / check-out */
export async function PATCH(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;
  const { id, status, action } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "id es obligatorio" }, { status: 400 });

  // ── Check-in / check-out de recepción ──
  if (action === "checkin" || action === "checkout") {
    const existing = await prisma.reservation.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
    const updated = await prisma.reservation.update({
      where: { id },
      data: action === "checkin" ? { checkedInAt: new Date() } : { checkedOutAt: new Date() },
    });
    // Al hacer check-out, la habitación pasa a "sucia" para housekeeping
    if (action === "checkout") {
      const suite = await prisma.suite.findUnique({ where: { id: existing.suiteId }, select: { units: true } });
      for (let unit = 1; unit <= Math.max(1, suite?.units ?? 1); unit++) {
        await prisma.roomStatus.upsert({
          where: { suiteId_unit: { suiteId: existing.suiteId, unit } },
          create: { suiteId: existing.suiteId, unit, status: "DIRTY" },
          update: { status: "DIRTY" },
        });
      }
    }
    return NextResponse.json({
      ok: true,
      reservation: { id: updated.id, checkedInAt: updated.checkedInAt, checkedOutAt: updated.checkedOutAt },
    });
  }

  if (!status || !["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].includes(status)) {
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
        // Fidelización: al confirmar nace el cupón personal de re-reserva (idempotente)
        status === "CONFIRMED"
          ? createLoyaltyCoupon({
              id: full.id,
              reference: full.reference,
              guestEmail: full.guestEmail,
            })
          : Promise.resolve(null),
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
