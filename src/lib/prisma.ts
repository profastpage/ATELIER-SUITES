/**
 * Cliente Prisma compartido.
 * - Local: usa DATABASE_URL tal cual (SQLite dev.db).
 * - Vercel (demo): si DATABASE_URL apunta a prisma/demo.db (incluido en el
 *   deploy), el archivo vive en un directorio de solo-lectura; se copia a /tmp
 *   en arranque en frío para permitir conexión.
 */
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("file:")) return url;
  const raw = url.slice("file:".length);
  const abs = path.isAbsolute(raw) ? raw : path.join(process.cwd(), raw);
  const isDemo = /demo\.db$/.test(raw);
  const onServerless = !!process.env.VERCEL || !!process.env.LAMBDA_TASK_ROOT;
  if (!isDemo || !onServerless) return url;
  try {
    const tmp = path.join("/tmp", "demo.db");
    if (!fs.existsSync(tmp)) fs.copyFileSync(abs, tmp);
    return "file:" + tmp;
  } catch {
    return url;
  }
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    ...(resolveUrl() ? { datasources: { db: { url: resolveUrl() } } } : {}),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
