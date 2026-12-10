import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Diagnóstico del despliegue (solo información no sensible).
 * GET /api/health → estado de la conexión a la base de datos (Neon Postgres).
 */
export async function GET() {
  const url = process.env.DATABASE_URL;
  return NextResponse.json({
    hasDatabaseUrl: !!url,
    isPostgres: !!url && url.startsWith("postgres"),
    isPooled: !!url && url.includes("-pooler"),
    nodeEnv: process.env.NODE_ENV,
    vercel: !!process.env.VERCEL,
  });
}
