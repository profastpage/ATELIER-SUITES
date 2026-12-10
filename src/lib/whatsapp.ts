import { prisma } from "./prisma";
import { money } from "./utils";
import { brand } from "@/config/brand";

const PHONE_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const API_VERSION = "v21.0";

export function whatsappConfigured() {
  return Boolean(PHONE_ID && TOKEN);
}

/**
 * Envía un mensaje por WhatsApp Cloud API (Meta).
 * Requiere que el número del destinatario haya interactuado antes con el
 * business number O usar una plantilla de mensaje aprobada (template).
 */
export async function sendWhatsAppMessage(
  to: string,
  reservation: {
    reference: string;
    suiteName: string;
    checkIn: Date;
    checkOut: Date;
    guests: number;
    total: number;
  },
  reservationId: string,
  lang: "es" | "en" = "es",
) {
  const en = lang === "en";
  const log = async (status: string, error?: string) =>
    prisma.notificationLog.create({
      data: { reservationId, channel: "WHATSAPP", destination: to, status, error },
    });

  if (!whatsappConfigured()) {
    await log("FAILED", "WhatsApp Cloud API no configurado");
    throw new Error("WhatsApp Cloud API no configurado");
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const fmt = (d: Date) =>
    d.toLocaleDateString(en ? "en-US" : "es-PE", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });

  const body = en
    ? `Booking ${reservation.reference.toUpperCase()} confirmed.\n` +
      `${reservation.suiteName} · ${fmt(reservation.checkIn)} → ${fmt(reservation.checkOut)}\n` +
      `${reservation.guests} ${reservation.guests === 1 ? "guest" : "guests"} · Total ${money(reservation.total, "PEN", "en-US")}\n\n` +
      `Your personal concierge is one message away.`
    : `Reserva ${reservation.reference.toUpperCase()} confirmada.\n` +
      `${reservation.suiteName} · ${fmt(reservation.checkIn)} → ${fmt(reservation.checkOut)}\n` +
      `${reservation.guests} huéspedes · Total ${money(reservation.total)}\n\n` +
      `Su concierge personal está a un mensaje de distancia.`;

  try {
    const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${PHONE_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { preview_url: true, body: `${body}\n${appUrl}/booking/confirmation?ref=${reservation.reference}` },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      await log("FAILED", errText);
      throw new Error(`WhatsApp API ${res.status}: ${errText}`);
    }
    await log("SENT");
  } catch (err) {
    await log("FAILED", String(err));
    throw err;
  }
}

/** Fallback: enlace directo wa.me cuando la Cloud API no está configurada */
export function waMeLink(phone: string, message: string) {
  return `https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
}

export const conciergeLink = () =>
  process.env.WHATSAPP_CONCIERGE_LINK ?? `https://wa.me/${brand.whatsappDigits}`;
