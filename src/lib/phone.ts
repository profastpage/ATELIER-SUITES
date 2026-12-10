/**
 * Validación de números de WhatsApp por país (longitud del número nacional).
 * Ligero y sin dependencias: suficiente para detectar números incompletos
 * (p. ej. PE con menos de 9 dígitos) antes de crear la reserva.
 */

export interface Country {
  code: string;
  name: string;
  dial: string;
  flag: string;
}

/** Países frecuentes: el huésped elige su prefijo con bandera (Perú por defecto). */
export const COUNTRIES: Country[] = [
  { code: "PE", name: "Perú", dial: "51", flag: "🇵🇪" },
  { code: "US", name: "United States", dial: "1", flag: "🇺🇸" },
  { code: "ES", name: "España", dial: "34", flag: "🇪🇸" },
  { code: "MX", name: "México", dial: "52", flag: "🇲🇽" },
  { code: "AR", name: "Argentina", dial: "54", flag: "🇦🇷" },
  { code: "CL", name: "Chile", dial: "56", flag: "🇨🇱" },
  { code: "CO", name: "Colombia", dial: "57", flag: "🇨🇴" },
  { code: "BR", name: "Brasil", dial: "55", flag: "🇧🇷" },
  { code: "EC", name: "Ecuador", dial: "593", flag: "🇪🇨" },
  { code: "BO", name: "Bolivia", dial: "591", flag: "🇧🇴" },
  { code: "VE", name: "Venezuela", dial: "58", flag: "🇻🇪" },
  { code: "UY", name: "Uruguay", dial: "598", flag: "🇺🇾" },
  { code: "PY", name: "Paraguay", dial: "595", flag: "🇵🇾" },
  { code: "CA", name: "Canada", dial: "1", flag: "🇨🇦" },
  { code: "GB", name: "United Kingdom", dial: "44", flag: "🇬🇧" },
  { code: "FR", name: "France", dial: "33", flag: "🇫🇷" },
  { code: "DE", name: "Deutschland", dial: "49", flag: "🇩🇪" },
  { code: "IT", name: "Italia", dial: "39", flag: "🇮🇹" },
  { code: "NL", name: "Nederland", dial: "31", flag: "🇳🇱" },
  { code: "AU", name: "Australia", dial: "61", flag: "🇦🇺" },
  { code: "JP", name: "日本", dial: "81", flag: "🇯🇵" },
  { code: "CN", name: "中国", dial: "86", flag: "🇨🇳" },
  { code: "KR", name: "대한민국", dial: "82", flag: "🇰🇷" },
  { code: "IN", name: "India", dial: "91", flag: "🇮🇳" },
];

/** Longitudes válidas del número nacional (sin prefijo) por prefijo de país. */
export const LENGTHS: Record<string, number[]> = {
  "51": [9], // Perú (móvil)
  "1": [10],
  "34": [9],
  "52": [10],
  "54": [10],
  "56": [9],
  "57": [10],
  "55": [10, 11],
  "593": [9],
  "591": [8],
  "58": [10],
  "598": [8],
  "595": [9],
  "44": [10],
  "33": [9],
  "49": [10, 11],
  "39": [9, 10],
  "31": [9],
  "61": [9],
  "81": [9, 10],
  "86": [11],
  "82": [9, 10],
  "91": [10],
};

/** Acepta "+51 933 667 414", "933667414" o "51933667414" y devuelve solo dígitos sin el prefijo del país */
export function normalizeNational(raw: string, dial: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith(dial)) digits = digits.slice(dial.length);
  return digits;
}

export function validateNational(digits: string, dial: string): { ok: boolean; expected?: number[] } {
  if (!digits) return { ok: false };
  const expected = LENGTHS[dial];
  if (!expected) return { ok: digits.length >= 6 && digits.length <= 14 }; // país no listado
  return { ok: expected.includes(digits.length), expected };
}

/** Normaliza a E.164 completo (+prefijo + nacional) si es válido */
export function toE164(digits: string, dial: string): string | null {
  const v = validateNational(digits, dial);
  if (!v.ok) return null;
  return `+${dial}${digits}`;
}
