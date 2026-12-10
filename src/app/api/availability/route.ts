import { NextRequest, NextResponse } from "next/server";
import { findAvailableSuites } from "@/lib/availability";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/availability?checkIn=2026-12-20&checkOut=2026-12-24&guests=2
 * Consulta REAL a Prisma: descarta suites con reservas solapadas
 * o bloqueos de inventario para el rango solicitado.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const checkIn = sp.get("checkIn");
  const checkOut = sp.get("checkOut");
  const guests = Number(sp.get("guests") ?? 2);

  if (!checkIn || !checkOut || guests < 1) {
    return NextResponse.json({ error: "Fechas y huéspedes son obligatorios" }, { status: 400 });
  }

  const inD = new Date(checkIn);
  const outD = new Date(checkOut);
  if (Number.isNaN(inD.getTime()) || Number.isNaN(outD.getTime()) || outD <= inD) {
    return NextResponse.json({ error: "Rango de fechas inválido: checkOut debe ser posterior a checkIn" }, { status: 400 });
  }

  const suites = await findAvailableSuites({ checkIn: inD, checkOut: outD, guests });

  const nights = Math.max(1, Math.round((outD.getTime() - inD.getTime()) / 86_400_000));
  const result = suites.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    description: s.description,
    capacity: s.capacity,
    sizeSqm: s.sizeSqm,
    images: s.images as string[],
    amenities: s.amenities as string[],
    pricePerNight: s.basePrice,
    nights,
    total: s.basePrice * nights,
    currency: s.currency,
  }));

  return NextResponse.json({ suites: result });
}
