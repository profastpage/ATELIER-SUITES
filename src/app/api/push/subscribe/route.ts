import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

// El objeto PushSubscription del navegador llega tal cual vía sub.toJSON():
// { endpoint, expirationTime?, keys: { p256dh, auth } }
const schema = z.object({
  endpoint: z.string().url(),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  guestEmail: z.string().email().optional(),
});

/** GET /api/push/subscribe — expone la clave pública VAPID al cliente */
export async function GET() {
  return NextResponse.json({
    publicKey: process.env.VAPID_PUBLIC_KEY ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null,
  });
}

/** POST /api/push/subscribe — guarda/actualiza la suscripción push del navegador */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Suscripción inválida" }, { status: 400 });
  }

  const { endpoint, keys, guestEmail } = parsed.data;

  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { p256dh: keys.p256dh, auth: keys.auth, guestEmail: guestEmail ?? null },
    create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, guestEmail: guestEmail ?? null },
  });

  return NextResponse.json({ ok: true });
}

/** DELETE /api/push/subscribe?endpoint=… — anula la suscripción */
export async function DELETE(req: NextRequest) {
  const endpoint = req.nextUrl.searchParams.get("endpoint");
  if (!endpoint) return NextResponse.json({ error: "endpoint requerido" }, { status: 400 });
  await prisma.pushSubscription.deleteMany({ where: { endpoint } });
  return NextResponse.json({ ok: true });
}
