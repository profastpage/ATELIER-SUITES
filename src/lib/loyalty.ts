import { prisma } from "./prisma";

/**
 * CUPÓN AUTOMÁTICO DE RE-RESERVA (fidelización sin fricción).
 *
 * Cada reserva CONFIRMADA genera un cupón personal de un solo uso para la
 * PRÓXIMA estadía del huésped. El hotel no hace nada: el sistema fideliza solo.
 * El cupón viaja por el flujo PromoCode existente (validación /api/promo,
 * descuento en servidor, consumo atómico en la transacción de reserva).
 */
export const LOYALTY_PERCENT = 10; // % sobre el alojamiento
export const LOYALTY_PREFIX = "VUELVE";
export const LOYALTY_EXPIRE_MONTHS = 6;

/** Sufijo aleatorio corto, sin caracteres ambiguos (0/O, 1/I/L excluidos). */
function suffix() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

/**
 * Crea el cupón de fidelización de una reserva CONFIRMADA (idempotente:
 * si la reserva ya tiene cupón, devuelve el existente sin duplicar).
 * Devuelve el PromoCode creado/encontrado, o null si se agotan los reintentos.
 */
export async function createLoyaltyCoupon(reservation: {
  id: string;
  reference: string;
  guestEmail: string;
}) {
  if (!reservation.guestEmail) return null;

  // Sin duplicados: 1 cupón por reserva
  const existing = await prisma.promoCode.findFirst({
    where: { reservationId: reservation.id },
  });
  if (existing) return existing;

  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + LOYALTY_EXPIRE_MONTHS);

  // Reintentos ante colisión de código (code es @unique)
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.promoCode.create({
        data: {
          code: `${LOYALTY_PREFIX}-${suffix()}`,
          percent: LOYALTY_PERCENT,
          maxUses: 1,
          active: true,
          email: reservation.guestEmail.toLowerCase(), // cupón personal
          note: `Fidelización automática — ref. ${reservation.reference.toUpperCase()}`,
          reservationId: reservation.id,
          expiresAt,
        },
      });
    } catch {
      // código duplicado: reintenta con otro sufijo
    }
  }
  return null;
}
