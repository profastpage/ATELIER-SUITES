import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertSuiteAvailable, SOLD_OUT } from "@/lib/availability";
import { LENGTHS } from "@/lib/phone";
import { nightsBetween } from "@/lib/utils";
import { generateReference } from "@/lib/reference";
import { sendConfirmationEmail, sendHotelNotification } from "@/lib/mailer";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { sendPushToAll } from "@/lib/push";
import { brand } from "@/config/brand";
import { createLoyaltyCoupon } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  suiteId: z.string().min(1),
  guestName: z.string().min(2),
  guestEmail: z.string().email(),
  guestPhone: z.string().regex(/^\+[1-9]\d{7,14}$/, "Teléfono E.164 (ej. +34600123456)"),
  checkIn: z.string(),
  checkOut: z.string(),
  guests: z.number().int().min(1).max(10),
  extras: z
    .array(z.object({ extraId: z.string(), quantity: z.number().int().min(1).max(10) }))
    .default([]),
  notes: z.string().max(1000).optional(),
  promoCode: z.string().max(32).optional(),
  lang: z.enum(["es", "en"]).optional(),
});

/** Zona horaria del hotel para validar "hoy" correctamente. */
const HOTEL_TZ = process.env.HOTEL_TIMEZONE ?? "America/Lima";
function hotelToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: HOTEL_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
const dayOf = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Limitador de peticiones en memoria (por IP).
 * Suficiente para una instancia; en producción serverless usar Redis/Upstash.
 */
const RATE_LIMIT = 6; // reservas por ventana
const RATE_WINDOW = 10 * 60 * 1000; // 10 minutos
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW);
  if (recent.length >= RATE_LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  // Limpieza oportunista para no crecer sin límite
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW)) hits.delete(k);
  }
  return false;
}

/** Normaliza teléfonos locales a E.164 usando el prefijo del país del hotel */
function normalizePhone(raw: string) {
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) return "+" + cleaned.slice(1);
  if (cleaned.startsWith("00")) return "+" + cleaned.slice(2);
  const cc = process.env.DEFAULT_COUNTRY_CODE ?? "51"; // Perú por defecto
  const digits = cleaned.replace(/\D/g, "");
  return `+${cc}${digits}`;
}

/** Valida el teléfono contra longitudes reales por país (rechaza números incompletos) */
function phoneIsValid(e164: string): boolean {
  const digits = e164.slice(1).replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return false; // límites E.164
  // Localiza el prefijo de país más largo que coincida con nuestra tabla
  for (let l = 4; l >= 1; l--) {
    const dial = digits.slice(0, l);
    if (LENGTHS[dial]) return LENGTHS[dial].includes(digits.length - l);
  }
  return true; // país no listado: solo límites E.164
}

/**
 * POST /api/reservations
 *
 * Transacción serializable:
 *   1. Verifica contra Prisma que la suite NO esté ocupada
 *      (checkIn/checkOut contra reservas PENDING/CONFIRMED y bloqueos de inventario).
 *   2. Crea la reserva con el precio calculado en el SERVIDOR.
 *
 * Tras la creación dispara en paralelo (allSettled, nunca bloquea la respuesta):
 *   1. Email (Nodemailer) con itinerario, política y link a Google Calendar
 *   2. WhatsApp (Meta Cloud API) con resumen + link al concierge
 *   3. Web Push (VAPID) de confirmación al dispositivo del huésped
 */
export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";
  const rawBody = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const en = rawBody?.lang === "en";
  const tr = (es: string, eng: string) => (en ? eng : es);
  if (rateLimited(ip)) {
    return NextResponse.json(
      {
        error: tr(
          "Demasiadas solicitudes. Inténtelo de nuevo en unos minutos.",
          "Too many requests. Please try again in a few minutes.",
        ),
      },
      { status: 429 },
    );
  }
  if (rawBody && typeof rawBody.guestPhone === "string") {
    const e164 = normalizePhone(rawBody.guestPhone);
    if (!phoneIsValid(e164)) {
      return NextResponse.json(
        { error: tr(
            "El número de WhatsApp parece incompleto. Revise el prefijo del país y los dígitos.",
            "The WhatsApp number seems incomplete. Check the country code and digits.",
          ) },
        { status: 400 },
      );
    }
    rawBody.guestPhone = e164;
  }
  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => i.message).join(" · ");
    return NextResponse.json(
      { error: tr(`Datos inválidos: ${detail}`, `Invalid data: ${detail}`), issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const data = parsed.data;
  const lang = data.lang ?? "es";

  // ── Validación de fechas: checkOut DEBE ser posterior a checkIn ──
  const checkIn = new Date(data.checkIn);
  const checkOut = new Date(data.checkOut);
  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    return NextResponse.json({ error: tr("Formato de fecha inválido", "Invalid date format") }, { status: 400 });
  }
  if (checkOut <= checkIn) {
    return NextResponse.json(
      { error: tr("La fecha de salida debe ser posterior a la de entrada", "Check-out must be after check-in") },
      { status: 400 },
    );
  }
  if (dayOf(checkIn) < hotelToday()) {
    return NextResponse.json(
      { error: tr("La fecha de entrada no puede estar en el pasado", "Check-in date cannot be in the past") },
      { status: 400 },
    );
  }

  const suite = await prisma.suite.findUnique({ where: { id: data.suiteId } });
  if (!suite || !suite.active) {
    return NextResponse.json({ error: tr("Suite no encontrada", "Suite not found") }, { status: 404 });
  }
  if (data.guests > suite.capacity) {
    return NextResponse.json(
      {
        error: tr(
          `La suite admite un máximo de ${suite.capacity} huéspedes`,
          `This suite accepts a maximum of ${suite.capacity} guests`,
        ),
      },
      { status: 409 },
    );
  }

  // ── Cálculo de tarifas en el SERVIDOR (nunca confiar en el cliente) ──
  const nights = nightsBetween(checkIn, checkOut);
  const roomTotal = suite.basePrice * nights;

  // ── Código de descuento: validación en servidor (activo, vigente, usos disponibles) ──
  let discount = 0;
  let appliedPromo: { code: string; percent: number } | null = null;
  if (data.promoCode?.trim()) {
    const code = data.promoCode.trim().toUpperCase();
    const promo = await prisma.promoCode.findUnique({ where: { code } });
    const valid =
      promo &&
      promo.active &&
      promo.usedCount < promo.maxUses &&
      (!promo.expiresAt || promo.expiresAt > new Date());
    if (!valid) {
      return NextResponse.json(
        { error: tr(
            "El código de descuento no es válido o ya expiró.",
            "The discount code is not valid or has expired.",
          ) },
        { status: 400 },
      );
    }
    // Cupón personal (fidelización): solo lo redime el huésped original
    if (promo!.email && data.guestEmail.toLowerCase() !== promo!.email.toLowerCase()) {
      return NextResponse.json(
        { error: tr(
            "Este código es personal y corresponde a otro huésped.",
            "This code is personal and belongs to another guest.",
          ) },
        { status: 400 },
      );
    }
    appliedPromo = { code: promo!.code, percent: promo!.percent };
    discount = Math.round((roomTotal * promo!.percent) / 100);
  }
  const promoCodeToApply = appliedPromo?.code ?? null;

  const extraDefs = data.extras.length
    ? await prisma.extra.findMany({ where: { id: { in: data.extras.map((e) => e.extraId) }, active: true } })
    : [];
  const extrasData = data.extras
    .map((e) => {
      const def = extraDefs.find((d) => d.id === e.extraId);
      if (!def) return null;
      return { extraId: def.id, name: def.name, unitPrice: def.unitPrice, quantity: e.quantity };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);
  const extrasTotal = extrasData.reduce((sum, e) => sum + e.unitPrice * e.quantity, 0);
  const total = roomTotal + extrasTotal;

  // ── Transacción: re-chequeo de ocupación + creación atómica ──
  let reservation;
  // Confirmación instantánea (decisión 11/12/2026): toda reserva pública nace
  // CONFIRMADA y el huésped recibe su correo al instante, además de la copia al hotel.
  // El flujo de adelanto (brand.payment) queda desactivado para el sitio público.
  const depositMode = false;
  try {
    reservation = await prisma.$transaction(async (tx) => {
      await assertSuiteAvailable(tx, suite.id, checkIn, checkOut); // lanza SOLD_OUT si hay solape
      const created = await tx.reservation.create({
        data: {
          reference: generateReference(),
          suiteId: suite.id,
          guestName: data.guestName,
          guestEmail: data.guestEmail,
          guestPhone: data.guestPhone,
          checkIn,
          checkOut,
          guests: data.guests,
          nights,
          roomTotal,
          extrasTotal,
          total,
          discount,
          promoCode: appliedPromo?.code ?? null,
          currency: suite.currency,
          notes: data.notes,
          status: depositMode ? "PENDING" : "CONFIRMED",
          extras: { create: extrasData },
        },
        include: { extras: true, suite: true },
      });
      // Consumo del código: atómico con la reserva (misma transacción)
      const codeToConsume = promoCodeToApply as string | undefined;
      if (codeToConsume) {
        await tx.promoCode.updateMany({
          where: { code: codeToConsume, active: true },
          data: { usedCount: { increment: 1 } },
        });
      }
      return created;
    });
  } catch (err) {
    if (err instanceof SOLD_OUT) {
      return NextResponse.json(
        {
          error: tr(
            "La suite acaba de ser reservada para estas fechas. Elija otro rango.",
            "This suite was just booked for those dates. Please choose another range.",
          ),
        },
        { status: 409 },
      );
    }
    throw err;
  }

  // ── Disparo automatizado de confirmaciones (paralelo, a prueba de fallos parciales) ──
  const emailPayload = {
    reference: reservation.reference,
    guestName: reservation.guestName,
    suiteName: suite.name,
    checkIn,
    checkOut,
    guests: reservation.guests,
    total: reservation.total,
    currency: reservation.currency,
    discount: reservation.discount,
    promoCode: reservation.promoCode,
    extras: reservation.extras.map((e) => ({ name: e.name, quantity: e.quantity, unitPrice: e.unitPrice })),
  };

  // ── Confirmaciones automatizadas (email huésped + copia hotel + WhatsApp + push) ──
  // Se disparan DESPUÉS de responder al cliente (after): el botón "Confirmar"
  // nunca se congela esperando al relay de correo o a WhatsApp Cloud API.
  after(async () => {
    // Fidelización: cupón personal de re-reserva (10%, un uso, mismo email)
    // Solo cuando la reserva nace CONFIRMADA; en modo adelanto lo dispara
    // el PATCH del panel al confirmar.
    if (!depositMode) {
      try {
        await createLoyaltyCoupon({
          id: reservation.id,
          reference: reservation.reference,
          guestEmail: reservation.guestEmail,
        });
      } catch {
        // El cupón nunca debe impedir la reserva
      }
    }
    await Promise.allSettled([
      sendConfirmationEmail(reservation.guestEmail, emailPayload, reservation.id, lang),
      sendHotelNotification(
        emailPayload,
        {
          guestEmail: reservation.guestEmail,
          guestPhone: reservation.guestPhone,
          notes: reservation.notes,
        },
        reservation.id,
      ),
      sendWhatsAppMessage(
        reservation.guestPhone,
        {
          reference: reservation.reference,
          suiteName: suite.name,
          checkIn,
          checkOut,
          guests: reservation.guests,
          total: reservation.total,
        },
        reservation.id,
        lang,
      ),
      sendPushToAll(
        {
          title: lang === "en" ? "Booking confirmed · Atelier Suites" : "Reserva confirmada · Atelier Suites",
          body: `${suite.name}, ${checkIn.toLocaleDateString(lang === "en" ? "en-US" : "es-PE", { day: "numeric", month: "long", timeZone: "UTC" })}. Ref. ${reservation.reference.toUpperCase()}.`,
          url: `/booking/confirmation?ref=${reservation.reference}`,
          tag: `reservation-${reservation.reference}`,
        },
        reservation.guestEmail,
        reservation.id,
      ),
    ]);
  });

  return NextResponse.json(
    {
      reservation: {
        id: reservation.id,
        reference: reservation.reference,
        suite: { name: suite.name, slug: suite.slug },
        checkIn: reservation.checkIn,
        checkOut: reservation.checkOut,
        guests: reservation.guests,
        nights,
        roomTotal,
        extrasTotal,
        discount,
        finalTotal: total - discount,
        promoCode: appliedPromo?.code ?? null,
        total: reservation.total,
        currency: reservation.currency,
      },
      // Instrucciones de pago cuando la reserva nace pendiente de adelanto
      payment: depositMode
        ? {
            required: true,
            deposit: brand.payment.deposit,
            yape: brand.payment.yape ?? null,
            account: brand.payment.account ?? null,
            holder: brand.payment.holder ?? null,
          }
        : null,
    },
    { status: 201 },
  );
}

/** GET /api/reservations?ref=XXXX — consulta pública de una reserva por referencia */
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref");
  if (!ref) return NextResponse.json({ error: "ref requerido" }, { status: 400 });

  // Acepta "ME8A6M", "ATS-ME8A6M", "ats-me8a6m", con espacios o guiones bajos
  const clean = ref.trim().toUpperCase().replace(/[\s_-]+/g, "");
  const candidate = clean.startsWith("ATS-") ? clean : `ATS-${clean}`;

  const reservation = await prisma.reservation.findFirst({
    where: { reference: { in: [ref, ref.toLowerCase(), ref.toUpperCase(), clean, candidate] } },
    include: { suite: { select: { name: true, slug: true } }, extras: true },
  });
  if (!reservation) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });

  // Cupón de fidelización asociado a esta reserva (tarjeta + pasaporte)
  const loyaltyCoupon = await prisma.promoCode.findFirst({
    where: { reservationId: reservation.id, active: true },
    select: { code: true, percent: true },
  });

  return NextResponse.json({
    reservation: {
      reference: reservation.reference,
      status: reservation.status,
      suiteName: reservation.suite.name,
      guestName: reservation.guestName,
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      guests: reservation.guests,
      nights: reservation.nights,
      total: reservation.total,
      discount: reservation.discount,
      finalTotal: reservation.total - reservation.discount,
      promoCode: reservation.promoCode,
      currency: reservation.currency,
      extras: reservation.extras.map((e) => ({ name: e.name, quantity: e.quantity, unitPrice: e.unitPrice })),
      loyaltyCoupon: loyaltyCoupon ? { code: loyaltyCoupon.code, percent: loyaltyCoupon.percent } : null,
    },
  });
}
