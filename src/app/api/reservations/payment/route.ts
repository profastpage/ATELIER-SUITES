import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * PUT /api/reservations/payment — el huésped registra el N° de operación
 * de su adelanto (público, identificado por referencia).
 * El hotel luego valida el pago en el panel: PENDING → CONFIRMED.
 */
export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const ref = typeof body?.ref === "string" ? body.ref : "";
  const op = typeof body?.paymentRef === "string" ? body.paymentRef.trim() : "";
  if (!ref || op.length < 4) {
    return NextResponse.json(
      { error: "Referencia y número de operación (mín. 4 caracteres) son obligatorios" },
      { status: 400 },
    );
  }

  const clean = ref.trim().toUpperCase().replace(/[\s_-]+/g, "");
  const candidate = clean.startsWith("ATS-") ? clean : `ATS-${clean}`;
  const reservation = await prisma.reservation.findFirst({
    where: { reference: { in: [ref, ref.toLowerCase(), ref.toUpperCase(), clean, candidate] } },
  });
  if (!reservation) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
  if (reservation.status !== "PENDING") {
    return NextResponse.json({ error: "Esta reserva ya no requiere pago" }, { status: 409 });
  }

  await prisma.reservation.update({ where: { id: reservation.id }, data: { paymentRef: op } });
  return NextResponse.json({ ok: true, message: "Pago registrado. El hotel lo confirmará en breve." });
}
