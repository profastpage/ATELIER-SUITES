import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const CURRENCY_SYMBOLS: Record<string, string> = { PEN: "S/", EUR: "€", USD: "$" };

export function formatCents(cents: number, currency = "PEN", locale = "es-PE") {
  // Símbolo explícito para que el sol se muestre como "S/" también en inglés.
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(cents / 100);
  return `${symbol} ${amount}`;
}

export function formatDate(date: string | Date, locale = "es-ES") {
  // Las fechas se guardan como medianoche UTC del día de calendario.
  // Formateamos en UTC para evitar el desfase de un día en Lima (UTC-5).
  return new Date(date).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Símbolos monetarios explícitos (independientes del locale). */
const CURRENCY_SYMBOLS_EXPORTED: Record<string, string> = { PEN: "S/", EUR: "€", USD: "$" };

/** Importe en céntimos → "S/ 1,450" para emails y mensajes. */
export function money(cents: number, currency = "PEN", locale = "es-PE") {
  const symbol = CURRENCY_SYMBOLS_EXPORTED[currency] ?? currency;
  return `${symbol} ${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(cents / 100)}`;
}

/** Día local del navegador en formato YYYY-MM-DD (evita el salto UTC). */
export function localDay(d: Date = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** Noches entre dos fechas (mediodía check-in → mediodía check-out) */
export function nightsBetween(checkIn: Date, checkOut: Date) {
  const ms = checkOut.getTime() - checkIn.getTime();
  return Math.max(1, Math.round(ms / 86_400_000));
}
