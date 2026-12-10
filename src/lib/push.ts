import webpush from "web-push";
import { prisma } from "./prisma";

let configured = false;

export function pushConfigured() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

/** Configura web-push con las claves VAPID una sola vez por proceso. */
function ensureConfigured() {
  if (!pushConfigured()) throw new Error("Claves VAPID no configuradas (npm run vapid → .env)");
  if (!configured) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT ?? "mailto:reservas@atelier-suites.com",
      process.env.VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!,
    );
    configured = true;
  }
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  requireInteraction?: boolean;
}

/** Envía una notificación push real a todas las suscripciones (o a un email concreto). */
export async function sendPushToAll(payload: PushPayload, guestEmail?: string, reservationId?: string) {
  ensureConfigured();

  const subs = await prisma.pushSubscription.findMany({
    where: guestEmail ? { guestEmail } : {},
  });

  let sent = 0;
  let failed = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
        );
        sent++;
        await prisma.notificationLog.create({
          data: { reservationId, channel: "PUSH", destination: sub.endpoint.slice(0, 120), status: "SENT" },
        });
      } catch (err: unknown) {
        failed++;
        const status = (err as { statusCode?: number }).statusCode;
        // 404/410 → suscripción caducada: se elimina
        if (status === 404 || status === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
        }
        await prisma.notificationLog.create({
          data: {
            reservationId,
            channel: "PUSH",
            destination: sub.endpoint.slice(0, 120),
            status: "FAILED",
            error: String(err).slice(0, 500),
          },
        });
      }
    }),
  );

  return { attempted: subs.length, sent, failed };
}
