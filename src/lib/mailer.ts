import nodemailer from "nodemailer";
import { money } from "./utils";
import { brand } from "@/config/brand";
import { waLink, hotelToGuestMessage } from "./whatsapp-templates";

const host = process.env.SMTP_HOST;
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;

export function mailerConfigured() {
  return Boolean(process.env.GAS_WEBAPP_URL || (host && user && pass));
}

/**
 * Envío vía Google Apps Script (relay gratuito con Gmail).
 * Devuelve true si se envió, false si no está configurado.
 * Lanza si está configurado pero falla.
 */
async function sendViaGoogleAppsScript(to: string, subject: string, html: string) {
  const url = process.env.GAS_WEBAPP_URL;
  if (!url) return false;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: process.env.GAS_SHARED_SECRET,
      to,
      subject,
      html,
    }),
    redirect: "follow", // Apps Script responde con una redirección 302
    signal: AbortSignal.timeout(20_000), // nunca colgar más de 20s
  });
  if (!res.ok) throw new Error(`GAS relay ${res.status}`);
  const data = (await res.json()) as { ok?: boolean; error?: string };
  if (!data.ok) throw new Error(`GAS relay: ${data.error ?? "error desconocido"}`);
  return true;
}

function transport() {
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 465),
    secure: Number(process.env.SMTP_PORT ?? 465) === 465,
    auth: { user, pass },
    // Límites duros: un SMTP lento no puede frenar la reserva
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  });
}

/** Enlace "Añadir a Google Calendar" (funciona sin OAuth: se abre en el calendario del huésped) */
export function googleCalendarUrl(opts: {
  title: string;
  details: string;
  location: string;
  start: Date;
  end: Date;
}) {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    details: opts.details,
    location: opts.location,
    dates: `${fmt(opts.start)}/${fmt(opts.end)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildConfirmationEmail(
  res: {
    reference: string;
    guestName: string;
    suiteName: string;
    checkIn: Date;
    checkOut: Date;
    guests: number;
    total: number;
    discount?: number;
    promoCode?: string | null;
    currency: string;
    extras: { name: string; quantity: number; unitPrice: number }[];
  },
  lang: "es" | "en" = "es",
) {
  const en = lang === "en";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const fmtDate = (date: Date) =>
    date.toLocaleDateString(en ? "en-US" : "es-PE", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  const gcal = googleCalendarUrl({
    title: `${en ? "Stay at" : "Estancia en"} ${brand.nameShort} · ${res.suiteName}`,
    details: `${en ? "Booking" : "Reserva"} ${res.reference}. ${res.guests} ${en ? "guests" : "huéspedes"}. ${appUrl}/booking/confirmation?ref=${res.reference}`,
    location: brand.location,
    start: res.checkIn,
    end: res.checkOut,
  });

  const extrasRows = res.extras.length
    ? res.extras
        .map(
          (e) =>
            `<tr><td style="padding:8px 0;border-bottom:1px solid #222;">${e.name} × ${e.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #222;text-align:right;white-space:nowrap;">${money(e.unitPrice, res.currency, en ? "en-US" : "es-PE")} × ${e.quantity} = <span style="color:#e8e3d9;">${money(e.unitPrice * e.quantity, res.currency, en ? "en-US" : "es-PE")}</span></td></tr>`,
        )
        .join("")
    : "";

  const html = `
  <div style="background:#0c0f14;color:#e8e3d9;font-family:Helvetica,Arial,sans-serif;max-width:640px;">
    <div style="padding:48px 48px 24px;">
      <p style="letter-spacing:0.35em;font-size:11px;color:#b39159;margin:0;">${brand.name.toUpperCase()}</p>
      <h1 style="font-family:Georgia,serif;font-weight:400;font-size:32px;margin:24px 0 8px;">${
        en ? `Dear ${res.guestName},` : `Estimado/a ${res.guestName},`
      }</h1>
      <p style="line-height:1.7;color:#a9a39a;">${
        en
          ? "Your booking is confirmed. No middlemen, no commissions: this email is your reference."
          : "Su reserva está confirmada. No existen intermediarios ni comisiones: este correo es su única referencia."
      }</p>
    </div>
    <div style="margin:0 48px;border-top:1px solid #262a33;border-bottom:1px solid #262a33;padding:24px 0;">
      <p style="margin:0 0 16px;letter-spacing:0.2em;font-size:11px;color:#b39159;">${en ? "REFERENCE" : "REFERENCIA"} ${res.reference.toUpperCase()}</p>
      <p style="margin:0 0 20px;background:#161a22;border:1px solid #b39159;padding:14px 18px;font-size:15px;">
        ${en ? "Your booking code is:" : "El código de su reserva es:"}
        <strong style="display:block;margin-top:8px;font-size:24px;letter-spacing:0.2em;color:#b39159;">${res.reference.toUpperCase()}</strong>
        <span style="font-size:11px;color:#a9a39a;">${en ? "Use it at " + appUrl + "/account to find your booking" : "Úselo en " + appUrl + "/account para encontrar su reserva"}</span>
      </p>
      <p style="margin:0;font-family:Georgia,serif;font-size:22px;">${res.suiteName}</p>
      <p style="margin:8px 0 0;color:#a9a39a;">
        ${fmtDate(res.checkIn)} — ${fmtDate(res.checkOut)} · ${res.guests} ${en ? (res.guests === 1 ? "guest" : "guests") : res.guests === 1 ? "huésped" : "huéspedes"}
      </p>
      ${extrasRows}
      ${
        res.discount
          ? `<tr><td style="padding:8px 0;border-bottom:1px solid #222;">${en ? "Discount" : "Descuento"} ${
              res.promoCode ? `(${res.promoCode})` : ""
            }</td><td style="padding:8px 0;border-bottom:1px solid #222;text-align:right;color:#8fd694;">− ${money(
              res.discount,
              res.currency,
              en ? "en-US" : "es-PE",
            )}</td></tr>
      <tr><td style="padding:8px 0;">${en ? "Total to pay" : "Total a pagar"}</td><td style="padding:8px 0;text-align:right;"><span style="text-decoration:line-through;color:#666;">${money(
        res.total,
        res.currency,
        en ? "en-US" : "es-PE",
      )}</span> <span style="font-size:18px;">${money(res.total - res.discount, res.currency, en ? "en-US" : "es-PE")}</span></td></tr>`
          : `<tr><td style="padding:8px 0;">${en ? "Total" : "Total"}</td><td style="padding:8px 0;text-align:right;">${money(
              res.total,
              res.currency,
              en ? "en-US" : "es-PE",
            )}</td></tr>`
      }
    </div>
    <div style="padding:24px 48px 48px;">
      <a href="${gcal}" style="display:inline-block;background:#b39159;color:#0c0f14;padding:14px 28px;text-decoration:none;letter-spacing:0.15em;font-size:12px;">${
        en ? "ADD TO GOOGLE CALENDAR" : "AÑADIR A GOOGLE CALENDAR"
      }</a>
      <p style="margin-top:32px;color:#5c5a54;font-size:12px;line-height:1.6;">
        ${
          en
            ? "Hotel policy: check-in from 14:00, check-out at 12:00. Free cancellation up to 7 days before arrival. Your concierge will message you on WhatsApp to prepare your arrival."
            : "Política del hotel: check-in a partir de las 14:00, check-out a las 12:00. Cancelación gratuita hasta 7 días antes de la llegada. Su concierge le escribirá por WhatsApp para preparar su llegada."
        }
      </p>
      <p style="margin-top:16px;color:#a9a39a;font-size:13px;line-height:1.7;">
        ${
          en
            ? `If there is anything we can do for you before your arrival — a celebration, a dietary preference, an early check-in — write to us on <a href="https://wa.me/51933667414" style="color:#b39159;">WhatsApp +51 933 667 414</a>. It will be a pleasure to take care of every detail.`
            : `Si hay algo que podamos hacer por usted antes de su llegada — una celebración, una preferencia de cocina, un check-in anticipado — escríbanos al <a href="https://wa.me/51933667414" style="color:#b39159;">WhatsApp +51 933 667 414</a>. Será un placer cuidar cada detalle.`
        }
      </p>
    </div>
  </div>`;

  return {
    subject: en
      ? `Booking ${res.reference.toUpperCase()} confirmed · ${brand.nameShort}`
      : `Reserva ${res.reference.toUpperCase()} confirmada · ${brand.nameShort}`,
    html,
  };
}

export async function deliverEmail(
  to: string,
  subject: string,
  html: string,
  reservationId: string,
) {
  const { prisma } = await import("./prisma");
  const log = async (status: string, error?: string) => {
    await prisma.notificationLog.create({
      data: { reservationId, channel: "EMAIL", destination: to, status, error },
    });
  };

  if (!mailerConfigured()) {
    await log("FAILED", "Correo no configurado (GAS o SMTP)");
    throw new Error("Correo no configurado (GAS o SMTP)");
  }

  // 1º: relay de Google Apps Script (gratis)
  let gasError: string | null = null;
  try {
    const sentViaGas = await sendViaGoogleAppsScript(to, subject, html);
    if (sentViaGas) {
      await log("SENT");
      return;
    }
  } catch (err) {
    gasError = String(err); // sin throw: probamos SMTP
  }

  // 2º: SMTP clásico (Nodemailer)
  try {
    await transport().sendMail({ from: process.env.MAIL_FROM ?? user, to, subject, html });
    await log("SENT");
  } catch (err) {
    await log("FAILED", gasError ? `GAS: ${gasError} | SMTP: ${err}` : String(err));
    throw err;
  }
}

export async function sendConfirmationEmail(
  to: string,
  reservation: Parameters<typeof buildConfirmationEmail>[0],
  reservationId: string,
  lang: "es" | "en" = "es",
) {
  const { subject, html } = buildConfirmationEmail(reservation, lang);
  await deliverEmail(to, subject, html, reservationId);
}

/**
 * Email de cambio de estado (cancelación / re-confirmación) para el huésped.
 * Lo dispara el panel admin al cambiar el estado de una reserva.
 */
export async function sendStatusEmail(
  to: string,
  res: {
    reference: string;
    guestName: string;
    suiteName: string;
    checkIn: Date;
    checkOut: Date;
    guests: number;
    total: number;
    currency: string;
  },
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED",
  reservationId: string,
  lang: "es" | "en" = "es",
) {
  if (status !== "CANCELLED" && status !== "CONFIRMED") return; // COMPLETED no notifica
  const en = lang === "en";
  const fmtDate = (date: Date) =>
    date.toLocaleDateString(en ? "en-US" : "es-PE", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const titles: Record<string, [string, string]> = {
    CANCELLED: en ? ["Booking cancelled", "Your booking has been cancelled."] : ["Reserva cancelada", "Su reserva ha sido cancelada."],
    CONFIRMED: en ? ["Booking confirmed", "Your booking has been confirmed."] : ["Reserva confirmada", "Su reserva ha sido confirmada."],
  };
  const [title, intro] = titles[status];
  const closing =
    status === "CANCELLED"
      ? en
        ? "The dates of your suite are now free. If you wish to rebook, visit our website or write to us on WhatsApp — it will be a pleasure to welcome you another time."
        : "Las fechas de su suite quedan nuevamente libres. Si desea reprogramar, visite nuestra web o escríbanos por WhatsApp — será un placer atenderle en otra ocasión."
      : en
        ? "We look forward to welcoming you. Your concierge will message you on WhatsApp before your arrival."
        : "Esperamos recibirle muy pronto. Su concierge le escribirá por WhatsApp antes de su llegada.";

  const subject = en
    ? `${title} · ${res.reference.toUpperCase()} · ${brand.nameShort}`
    : `${title} · ${res.reference.toUpperCase()} · ${brand.nameShort}`;

  const html = `
  <div style="background:#0c0f14;color:#e8e3d9;font-family:Helvetica,Arial,sans-serif;max-width:640px;">
    <div style="padding:48px 48px 24px;">
      <p style="letter-spacing:0.35em;font-size:11px;color:#b39159;margin:0;">${brand.name.toUpperCase()}</p>
      <h1 style="font-family:Georgia,serif;font-weight:400;font-size:32px;margin:24px 0 8px;">${en ? `Dear ${res.guestName},` : `Estimado/a ${res.guestName},`}</h1>
      <p style="line-height:1.7;color:#a9a39a;">${intro}</p>
    </div>
    <div style="margin:0 48px;border-top:1px solid #262a33;border-bottom:1px solid #262a33;padding:24px 0;">
      <p style="margin:0 0 16px;letter-spacing:0.2em;font-size:11px;color:#b39159;">${en ? "REFERENCE" : "REFERENCIA"} ${res.reference.toUpperCase()}</p>
      <p style="margin:0;font-family:Georgia,serif;font-size:22px;">${res.suiteName}</p>
      <p style="margin:8px 0 0;color:#a9a39a;">${fmtDate(res.checkIn)} — ${fmtDate(res.checkOut)} · ${res.guests} ${en ? (res.guests === 1 ? "guest" : "guests") : res.guests === 1 ? "huésped" : "huéspedes"}</p>
      <p style="margin:16px 0 0;font-size:18px;">${en ? "Total" : "Total"} ${money(res.total, res.currency, en ? "en-US" : "es-PE")}</p>
    </div>
    <div style="padding:24px 48px 48px;">
      <a href="${appUrl}/account?ref=${res.reference}" style="display:inline-block;background:#b39159;color:#0c0f14;padding:14px 28px;text-decoration:none;letter-spacing:0.15em;font-size:12px;">${en ? "VIEW MY BOOKING" : "VER MI RESERVA"}</a>
      <p style="margin-top:32px;color:#a9a39a;font-size:13px;line-height:1.7;">${closing}</p>
    </div>
  </div>`;

  await deliverEmail(to, subject, html, reservationId);
}

/**
 * Email con un código de descuento personal (creado desde el panel admin).
 */
export async function sendPromoEmail(
  to: string,
  promo: { code: string; percent: number; note?: string | null },
  refId: string,
  lang: "es" | "en" = "es",
) {
  const en = lang === "en";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const subject = en
    ? `Your ${promo.percent}% gift · ${brand.nameShort}`
    : `Su regalo del ${promo.percent}% · ${brand.nameShort}`;

  const html = `
  <div style="background:#0c0f14;color:#e8e3d9;font-family:Helvetica,Arial,sans-serif;max-width:640px;">
    <div style="padding:48px 48px 24px;">
      <p style="letter-spacing:0.35em;font-size:11px;color:#b39159;margin:0;">${brand.name.toUpperCase()}</p>
      <h1 style="font-family:Georgia,serif;font-weight:400;font-size:32px;margin:24px 0 8px;">${
        en ? `A ${promo.percent}% just for you.` : `Un ${promo.percent}% solo para usted.`
      }</h1>
      <p style="line-height:1.7;color:#a9a39a;">${
        en
          ? `As a thank-you for staying with us, here is a <strong style="color:#e8e3d9;">${promo.percent}% discount</strong> on your next stay${
              promo.note ? ` — ${promo.note}` : ""
            }.`
          : `Como agradecimiento por habernos elegido, le regalamos un <strong style="color:#e8e3d9;">${promo.percent}% de descuento</strong> en su próxima estadía${
              promo.note ? ` — ${promo.note}` : ""
            }.`
      }</p>
    </div>
    <div style="margin:0 48px;border-top:1px solid #262a33;border-bottom:1px solid #262a33;padding:24px 0;">
      <p style="margin:0 0 16px;letter-spacing:0.2em;font-size:11px;color:#b39159;">${en ? "YOUR CODE" : "SU CÓDIGO"}</p>
      <p style="margin:0;background:#161a22;border:1px solid #b39159;padding:14px 18px;font-size:15px;">
        <strong style="display:block;font-size:26px;letter-spacing:0.2em;color:#b39159;">${promo.code}</strong>
        <span style="font-size:11px;color:#a9a39a;">${
          en
            ? `Apply it when booking at ${appUrl}/suites — ${promo.percent}% off the room rate.`
            : `Aplíquelo al reservar en ${appUrl}/suites — ${promo.percent}% sobre el alojamiento.`
        }</span>
      </p>
    </div>
    <div style="padding:24px 48px 48px;">
      <a href="${appUrl}/suites" style="display:inline-block;background:#b39159;color:#0c0f14;padding:14px 28px;text-decoration:none;letter-spacing:0.15em;font-size:12px;">${
        en ? "BOOK WITH MY DISCOUNT" : "RESERVAR CON MI DESCUENTO"
      }</a>
      <p style="margin-top:32px;color:#a9a39a;font-size:13px;line-height:1.7;">${
        en
          ? "Thank you for booking directly with us. We look forward to welcoming you again."
          : "Gracias por reservar directamente con nosotros. Esperamos recibirle muy pronto."
      }</p>
    </div>
  </div>`;

  await deliverEmail(to, subject, html, refId);
}

/**
 * Copia interna de cada reserva al hotel (RESERVATIONS_EMAIL).
 * Por defecto: fastpagepro@gmail.com
 */
export async function sendHotelNotification(
  res: Parameters<typeof buildConfirmationEmail>[0],
  details: { guestEmail: string; guestPhone: string; notes?: string | null },
  reservationId: string,
) {
  const to = process.env.RESERVATIONS_EMAIL;
  if (!to) return;

  const subject = `[NUEVA RESERVA] ${res.reference.toUpperCase()} · ${res.suiteName} · ${res.guestName}`;
  // Mensaje WhatsApp listo para enviar: amable, ordenado y con emojis
  const outreach = hotelToGuestMessage({
    reference: res.reference,
    suiteName: res.suiteName,
    checkIn: res.checkIn,
    checkOut: res.checkOut,
    nights: Math.max(1, Math.round((res.checkOut.getTime() - res.checkIn.getTime()) / 86_400_000)),
    guests: res.guests,
    total: res.total,
    currency: res.currency,
    guestName: res.guestName,
    extras: res.extras,
  });
  const outreachBtn = details.guestPhone.replace(/\D/g, "")
    ? `<a href="${waLink(details.guestPhone, outreach)}" style="display:inline-block;color:#0c0f14;background:#b39159;text-decoration:none;padding:10px 18px;margin:16px 0;font-size:12px;letter-spacing:0.15em;">📲 ESCRIBIR AL HUÉSPED POR WHATSAPP</a>`
    : "";
  const html = `
  <div style="background:#0c0f14;color:#e8e3d9;font-family:Helvetica,Arial,sans-serif;padding:40px;max-width:640px">
    <p style="letter-spacing:0.35em;font-size:11px;color:#b39159;margin:0">${brand.name.toUpperCase()} · RESERVAS</p>
    <h1 style="font-family:Georgia,serif;font-weight:400;font-size:28px;margin:20px 0">Nueva reserva confirmada</h1>
    <table style="width:100%;font-size:14px;border-collapse:collapse">
      <tr><td style="padding:8px 0;color:#a9a39a">Referencia</td><td>${res.reference.toUpperCase()}</td></tr>
      <tr><td style="padding:8px 0;color:#a9a39a">Suite</td><td>${res.suiteName}</td></tr>
      <tr><td style="padding:8px 0;color:#a9a39a">Huésped</td><td>${res.guestName}</td></tr>
      <tr><td style="padding:8px 0;color:#a9a39a">Email</td><td>${details.guestEmail}</td></tr>
      <tr><td style="padding:8px 0;color:#a9a39a">WhatsApp</td><td>${details.guestPhone}</td></tr>
      <tr><td style="padding:8px 0;color:#a9a39a">Fechas</td><td>${res.checkIn.toLocaleDateString("es-PE", { timeZone: "UTC" })} → ${res.checkOut.toLocaleDateString("es-PE", { timeZone: "UTC" })}</td></tr>
      <tr><td style="padding:8px 0;color:#a9a39a">Huéspedes</td><td>${res.guests}</td></tr>
      ${res.extras.map((e) => `<tr><td style="padding:8px 0;color:#a9a39a">Extra</td><td>${e.name} × ${e.quantity} — ${money(e.unitPrice * e.quantity, res.currency)}</td></tr>`).join("")}
      <tr><td style="padding:8px 0;color:#a9a39a">Total</td><td>${money(res.total, res.currency)}</td></tr>
      ${details.notes ? `<tr><td style="padding:8px 0;color:#a9a39a">Notas</td><td>${details.notes}</td></tr>` : ""}
    </table>
    ${outreachBtn}
    <p style="color:#a9a39a;font-size:12px;margin:8px 0 0">El mensaje ya va redactado, amable y con el detalle de la reserva: solo presione enviar para concretar. 🙌</p>
  </div>`;

  await deliverEmail(to, subject, html, reservationId);
}
