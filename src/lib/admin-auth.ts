import crypto from "crypto";
import type { NextRequest } from "next/server";

/**
 * Autenticación del panel del hotel.
 * - Sesión por cookie httpOnly firmada (HMAC + expiración 12 h) — login/logout en /admin.
 * - Bearer ADMIN_TOKEN para scripts / API externa (compatibilidad).
 * La contraseña de sesión es ADMIN_TOKEN (dev: Admin123).
 */
export const ADMIN_COOKIE = "admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function adminSecret(): string | undefined {
  return process.env.ADMIN_TOKEN ?? (process.env.NODE_ENV !== "production" ? "Admin123" : undefined);
}

/** Token de sesión = `<expiración>.<HMAC(secret, expiración)>` — no expone la contraseña. */
export function makeSessionValue(secret: string): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const sig = crypto.createHmac("sha256", secret).update(String(exp)).digest("hex").slice(0, 32);
  return `${exp}.${sig}`;
}

export function verifySessionValue(value: string | undefined, secret: string): boolean {
  if (!value) return false;
  const [expRaw, sig] = value.split(".");
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Date.now() || !sig) return false;
  const expected = crypto.createHmac("sha256", secret).update(String(exp)).digest("hex").slice(0, 32);
  return sig.length === expected.length && sig === expected;
}

export function isAdminRequest(req: NextRequest): boolean {
  const secret = adminSecret();
  if (!secret) return false;
  if (req.headers.get("authorization") === `Bearer ${secret}`) return true;
  return verifySessionValue(req.cookies.get(ADMIN_COOKIE)?.value, secret);
}
