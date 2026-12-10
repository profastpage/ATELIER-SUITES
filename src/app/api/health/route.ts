import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

/**
 * Diagnóstico del despliegue (solo información no sensible).
 * GET /api/health → estado de DATABASE_URL y del snapshot demo.db.
 */
export async function GET() {
  const url = process.env.DATABASE_URL;
  let file = "";
  let exists = false;
  let size = 0;
  if (url && url.startsWith("file:")) {
    const raw = url.slice("file:".length);
    file = path.isAbsolute(raw) ? raw : path.join(process.cwd(), raw);
    exists = fs.existsSync(file);
    if (exists) size = fs.statSync(file).size;
  }
  return NextResponse.json({
    hasDatabaseUrl: !!url,
    isFileUrl: !!url && url.startsWith("file:"),
    resolvedPath: file,
    fileExists: exists,
    fileSize: size,
    nodeEnv: process.env.NODE_ENV,
    vercel: !!process.env.VERCEL,
  });
}
