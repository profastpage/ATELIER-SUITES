import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-auth";

/**
 * GET  /api/admin/rooms — estado de habitaciones (recepción/housekeeping).
 * PATCH /api/admin/rooms — actualiza el estado de una unidad (CLEAN|DIRTY|OCCUPIED|BLOCKED).
 * Protegido con sesión del panel (cookie httpOnly) o Bearer ADMIN_TOKEN.
 */
function denied(req: NextRequest) {
  if (isAdminRequest(req)) return null;
  const token = process.env.ADMIN_TOKEN;
  if (!token && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "ADMIN_TOKEN no configurado" }, { status: 503 });
  }
  return NextResponse.json({ error: "No autorizado" }, { status: 401 });
}

const VALID = ["CLEAN", "DIRTY", "OCCUPIED", "BLOCKED"];

export async function GET(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;

  const suites = await prisma.suite.findMany({
    where: { active: true },
    orderBy: [{ basePrice: "asc" }],
    select: {
      id: true,
      name: true,
      units: true,
      roomStatus: { select: { unit: true, status: true, updatedAt: true } },
    },
  });

  const rooms = suites.flatMap((s) =>
    Array.from({ length: Math.max(1, s.units) }, (_, i) => {
      const st = s.roomStatus.find((r) => r.unit === i + 1);
      return {
        suiteId: s.id,
        unit: i + 1,
        name: s.units > 1 ? `${s.name} #${i + 1}` : s.name,
        status: st?.status ?? "CLEAN",
        updatedAt: st?.updatedAt ?? null,
      };
    }),
  );

  return NextResponse.json({ rooms });
}

export async function PATCH(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;
  const { suiteId, unit = 1, status } = await req.json().catch(() => ({}));
  if (!suiteId || !VALID.includes(status)) {
    return NextResponse.json({ error: "suiteId y status válido (CLEAN|DIRTY|OCCUPIED|BLOCKED)" }, { status: 400 });
  }
  const u = Math.max(1, Number(unit) || 1);
  const room = await prisma.roomStatus.upsert({
    where: { suiteId_unit: { suiteId, unit: u } },
    create: { suiteId, unit: u, status },
    update: { status },
  });
  return NextResponse.json({ ok: true, room: { suiteId: room.suiteId, unit: room.unit, status: room.status } });
}
