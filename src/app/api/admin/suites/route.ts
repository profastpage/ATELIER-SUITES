import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-auth";

/**
 * GET /api/admin/suites — inventario real de suites (panel admin).
 * PATCH /api/admin/suites — actualiza units / active / basePrice / featured de una suite.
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

export async function GET(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;

  const suites = await prisma.suite.findMany({
    orderBy: [{ active: "desc" }, { basePrice: "desc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      capacity: true,
      sizeSqm: true,
      basePrice: true,
      currency: true,
      units: true,
      active: true,
      featured: true,
    },
  });

  const totalUnits = suites.filter((s) => s.active).reduce((sum, s) => sum + Math.max(1, s.units), 0);
  return NextResponse.json({ suites, totalUnits });
}

export async function PATCH(req: NextRequest) {
  const refuse = denied(req);
  if (refuse) return refuse;

  const { id, units, active, basePrice, featured } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "id es obligatorio" }, { status: 400 });

  const data: { units?: number; active?: boolean; basePrice?: number; featured?: boolean } = {};
  if (units !== undefined) {
    const n = Number(units);
    if (!Number.isInteger(n) || n < 1 || n > 99) {
      return NextResponse.json({ error: "units debe ser un entero entre 1 y 99" }, { status: 400 });
    }
    data.units = n;
  }
  if (active !== undefined) data.active = Boolean(active);
  if (featured !== undefined) data.featured = Boolean(featured);
  if (basePrice !== undefined) {
    const p = Number(basePrice);
    if (!Number.isInteger(p) || p < 0) {
      return NextResponse.json({ error: "basePrice debe ser un entero ≥ 0 (céntimos)" }, { status: 400 });
    }
    data.basePrice = p;
  }

  const updated = await prisma.suite.update({ where: { id }, data });
  return NextResponse.json({ ok: true, suite: { id: updated.id, units: updated.units, active: updated.active, basePrice: updated.basePrice, featured: updated.featured } });
}
