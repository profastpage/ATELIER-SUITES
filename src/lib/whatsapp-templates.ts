import { brand } from "@/config/brand";
import { money } from "./utils";

/**
 * Plantillas de WhatsApp listas para enviar (click-to-chat).
 * Módulo puro: usable desde el servidor (correos) y desde el cliente (panel).
 */

export interface WaReservation {
  reference: string;
  suiteName: string;
  checkIn: string | Date;
  checkOut: string | Date;
  nights: number;
  guests: number;
  total: number;
  currency?: string;
  guestName?: string;
  extras?: { name: string; quantity: number; unitPrice?: number }[];
  lang?: "es" | "en";
}

/** Enlace click-to-chat de WhatsApp con mensaje prellenado */
export function waLink(phone: string, message: string): string {
  return `https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
}

const fmtDay = (d: string | Date, lang: "es" | "en") =>
  new Date(d).toLocaleDateString(lang === "en" ? "en-US" : "es-PE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/** Mensaje del HOTEL al huésped: amable, ordenado, formato limpio que carga perfecto en cualquier dispositivo (sin emojis: se corrompen en algunos relays/equipos). */
export function hotelToGuestMessage(res: WaReservation): string {
  const en = res.lang === "en";
  const extras = (res.extras ?? [])
    .map((e) =>
      en
        ? `• ${e.name} ×${e.quantity}${e.unitPrice ? ` — ${money(e.unitPrice * e.quantity, res.currency, "en-US")}` : ""}`
        : `• ${e.name} ×${e.quantity}${e.unitPrice ? ` — ${money(e.unitPrice * e.quantity, res.currency)}` : ""}`,
    )
    .join("\n");

  if (en) {
    return [
      `Hello ${res.guestName ?? ""}!`,
      `We're *${brand.nameShort}*, thanks for booking with us.`,
      ``,
      `*Your booking*`,
      `• Code: ${res.reference.toUpperCase()}`,
      `• Suite: ${res.suiteName}`,
      `• Dates: ${fmtDay(res.checkIn, "en")} → ${fmtDay(res.checkOut, "en")} (${res.nights} night${res.nights === 1 ? "" : "s"})`,
      `• Guests: ${res.guests}`,
      res.extras?.length ? `• Extras:\n${extras}` : "",
      `• Total: ${money(res.total, res.currency ?? "PEN", "en-US")}`,
      ``,
      `Is everything ready for your arrival? Check-in from 2:00 PM.`,
      `Reply here and we'll gladly take care of every detail.`,
    ].filter(Boolean).join("\n");
  }

  return [
    `¡Hola ${res.guestName ?? ""}!`,
    `Le escribimos de *${brand.nameShort}*. ¡Gracias por reservar con nosotros!`,
    ``,
    `*Su reserva*`,
    `• Código: ${res.reference.toUpperCase()}`,
    `• Suite: ${res.suiteName}`,
    `• Fechas: ${fmtDay(res.checkIn, "es")} → ${fmtDay(res.checkOut, "es")} (${res.nights} ${res.nights === 1 ? "noche" : "noches"})`,
    `• Huéspedes: ${res.guests}`,
    res.extras?.length ? `• Extras:\n${extras}` : "",
    `• Total: ${money(res.total, res.currency ?? "PEN")}`,
    ``,
    `¿Todo listo para su llegada? Check-in desde las 14:00.`,
    `Responda este mensaje y con gusto concretamos cada detalle de su estancia.`,
  ].filter(Boolean).join("\n");
}

/** Mensaje del HUÉSPED al hotel: confirma su llegada con su código (formato limpio, sin emojis). */
export function guestToHotelMessage(res: WaReservation): string {
  const en = res.lang === "en";
  if (en) {
    return [
      `Hello!`,
      `I just booked at *${brand.nameShort}*`,
      ``,
      `• Code: ${res.reference.toUpperCase()}`,
      `• Suite: ${res.suiteName}`,
      `• Dates: ${fmtDay(res.checkIn, "en")} → ${fmtDay(res.checkOut, "en")}`,
      `• Guests: ${res.guests}`,
      ``,
      `I'd like to confirm my arrival. See you soon!`,
    ].join("\n");
  }
  return [
    `¡Hola!`,
    `Acabo de reservar en *${brand.nameShort}*`,
    ``,
    `• Código: ${res.reference.toUpperCase()}`,
    `• Suite: ${res.suiteName}`,
    `• Fechas: ${fmtDay(res.checkIn, "es")} → ${fmtDay(res.checkOut, "es")}`,
    `• Huéspedes: ${res.guests}`,
    ``,
    `Quisiera confirmar mi llegada. ¡Nos vemos pronto!`,
  ].join("\n");
}
