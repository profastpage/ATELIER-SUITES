/**
 * Cliente Prisma compartido (singleton).
 *
 * Base de datos: PostgreSQL en Neon (Lakebase Postgres).
 * - DATABASE_URL          → conexión pooled (PgBouncer) para la app/serverless.
 * - DATABASE_URL_UNPOOLED → conexión directa; la usa Prisma para migraciones/seed
 *                           vía `directUrl` en prisma/schema.prisma.
 */
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
