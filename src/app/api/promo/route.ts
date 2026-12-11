import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/promo?code=XXXX — validación pública de un código de descuento.
 * Devuelve solo lo necesario para la vista previa del panel de reserva.
 */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  if (!code) return NextResponse.json({ valid: false });

  const promo = await prisma.promoCode.findUnique({ where: { code } });
  const valid =
    !!promo &&
    promo.active &&
    promo.usedCount < promo.maxUses &&
    (!promo.expiresAt || promo.expiresAt > new Date());

  return NextResponse.json({
    valid,
    percent: valid ? promo!.percent : 0,
  });
}
