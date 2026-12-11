import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-auth";
import { sendPromoEmail } from "@/lib/mailer";
import { sendPushToAll } from "@/lib/push";

/**
 * GET  /api/admin/promos — lista de códigos de descuento.
 * POST  /api/admin/promos — crea un código y (si hay email) notifica al cliente (email + push).
 * PATCH /api/admin/promos — activa/desactiva un código.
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

  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return NextResponse.json({ promos });
}

export async function POST(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;

  const { code, percent, maxUses, expiresAt, note, email, lang } = await req.json().catch(() => ({}));
  const pct = Number(percent);
  if (!Number.isInteger(pct) || pct < 1 || pct > 90) {
    return NextResponse.json({ error: "percent debe ser un entero entre 1 y 90" }, { status: 400 });
  }
  const uses = Number(maxUses) || 1;
  const finalCode = (code && String(code).trim().toUpperCase()) || `ATS${pct}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const promo = await prisma.promoCode.create({
    data: {
      code: finalCode,
      percent: pct,
      maxUses: Number.isInteger(uses) && uses >= 1 ? uses : 1,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      note: note || null,
      email: email || null,
    },
  });

  // Notificación real al cliente (fire-and-forget: el panel nunca se bloquea)
  if (email) {
    void Promise.allSettled([
      sendPromoEmail(email, { code: promo.code, percent: promo.percent, note: promo.note }, promo.id, lang === "en" ? "en" : "es"),
      sendPushToAll(
        {
          title: lang === "en" ? `A ${promo.percent}% gift for you · Atelier Suites` : `Un ${promo.percent}% para usted · Atelier Suites`,
          body: lang === "en"
            ? `Your code ${promo.code}: ${promo.percent}% off your next stay.`
            : `Su código ${promo.code}: ${promo.percent}% de descuento en su próxima estadía.`,
          url: "/suites",
          tag: `promo-${promo.code}`,
        },
        email,
        promo.id,
      ),
    ]).catch(() => undefined);
  }

  return NextResponse.json({ ok: true, promo }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;

  const { id, active } = await req.json().catch(() => ({}));
  if (!id || typeof active !== "boolean") {
    return NextResponse.json({ error: "id y active (boolean) son obligatorios" }, { status: 400 });
  }
  const updated = await prisma.promoCode.update({ where: { id }, data: { active } });
  return NextResponse.json({ ok: true, promo: { id: updated.id, active: updated.active } });
}
