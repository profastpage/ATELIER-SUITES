import { randomBytes } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin caracteres ambiguos (0/O, 1/I)

/**
 * Referencia legible para el huésped: ATS-7K3M9Q
 * 6 caracteres (~1.000 millones de combinaciones), sin ambigüedad al dictarla por teléfono.
 */
export function generateReference(prefix = "ATS") {
  const bytes = randomBytes(6);
  let code = "";
  for (const b of bytes) code += ALPHABET[b % ALPHABET.length];
  return `${prefix}-${code}`;
}
