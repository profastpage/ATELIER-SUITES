import { NextRequest, NextResponse } from "next/server";
import { sendPushToAll, pushConfigured } from "@/lib/push";
import { isAdminRequest } from "@/lib/admin-auth";

/**
 * POST /api/push/send — Envía notificaciones push REALES (Web Push API / VAPID).
 * Protegido con ADMIN_TOKEN.
 *
 * Body:
 * {
 *   "title": "Tu check-in está listo",
 *   "body": "Su suite Horizonte está preparada. Le esperamos a partir de las 14:00.",
 *   "url": "/account",                 // opcional
 *   "guestEmail": "huésped@mail.com"   // opcional: envío segmentado
 * }
 */
export async function POST(req: NextRequest) {
  const token = process.env.ADMIN_TOKEN;
  if (!token && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "ADMIN_TOKEN no configurado" }, { status: 503 });
  }
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!pushConfigured()) {
    return NextResponse.json(
      { error: "Claves VAPID no configuradas. Ejecute: npm run vapid" },
      { status: 503 },
    );
  }

  const body = await req.json().catch(() => null);
  const { title, body: text, url, guestEmail, requireInteraction } = body ?? {};
  if (!title || !text) {
    return NextResponse.json({ error: "title y body son obligatorios" }, { status: 400 });
  }

  const result = await sendPushToAll(
    {
      title,
      body: text,
      url: typeof url === "string" ? url : "/",
      tag: `admin-${Date.now()}`,
      requireInteraction: requireInteraction === true,
    },
    typeof guestEmail === "string" && guestEmail.includes("@") ? guestEmail : undefined,
  );

  return NextResponse.json({ ok: true, ...result });
}
