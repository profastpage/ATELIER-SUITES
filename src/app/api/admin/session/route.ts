import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, adminSecret, makeSessionValue } from "@/lib/admin-auth";

/**
 * POST /api/admin/session — inicia sesión del panel (cookie httpOnly, 12 h).
 * DELETE /api/admin/session — cierra sesión.
 */
export async function POST(req: NextRequest) {
  const secret = adminSecret();
  if (!secret) {
    return NextResponse.json({ error: "ADMIN_TOKEN no configurado en el servidor" }, { status: 503 });
  }
  const { password } = await req.json().catch(() => ({}) as { password?: string });
  if (typeof password !== "string" || password !== secret) {
    return NextResponse.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, makeSessionValue(secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
