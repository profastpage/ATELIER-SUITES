"use client";

import { useCallback, useEffect, useState } from "react";
import { formatCents, formatDate } from "@/lib/utils";
import { waLink, hotelToGuestMessage } from "@/lib/whatsapp-templates";

interface ResRow {
  id: string;
  reference: string;
  status: string;
  paymentRef: string | null;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  suite: { name: string };
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  total: number;
  currency: string;
  extras: { name: string; quantity: number }[];
  createdAt: string;
}

interface PromoRow {
  id: string;
  code: string;
  percent: number;
  active: boolean;
  note: string | null;
  email: string | null;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
}

interface RoomRow {
  suiteId: string;
  unit: number;
  name: string;
  status: string;
  updatedAt: string | null;
}

interface DailyReport {
  arrivals: number;
  departures: number;
  inHouse: number;
  revenueToday: number;
  revenueThisMonth: number;
  roomsToClean: number;
  commissionsThisMonth: number;
  reservationsThisMonth: number;
}

interface SuiteRow {
  id: string;
  slug: string;
  name: string;
  capacity: number;
  sizeSqm: number;
  basePrice: number;
  currency: string;
  units: number;
  active: boolean;
  featured: boolean;
}

/**
 * Panel del hotel con sesión real:
 * login por contraseña (cookie httpOnly, 12 h) + cerrar sesión.
 * Feed en tiempo real cada 15 s y cambio de estado de reservas.
 */
export default function AdminPage() {
  const [rows, setRows] = useState<ResRow[]>([]);
  const [occupancy, setOccupancy] = useState(0);
  const [subscribers, setSubscribers] = useState(0);
  const [authed, setAuthed] = useState<boolean | null>(null); // null = comprobando
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Composer de notificaciones
  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [pushEmail, setPushEmail] = useState("");
  const [pushResult, setPushResult] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  // Inventario de suites (unidades físicas reales)
  const [suites, setSuites] = useState<SuiteRow[]>([]);
  // Códigos de descuento
  const [promos, setPromos] = useState<PromoRow[]>([]);
  const [promoForm, setPromoForm] = useState({ percent: 10, maxUses: 1, email: "", note: "", expires: "" });
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  // Recepción: reporte del día, estados de habitación y walk-ins
  const [report, setReport] = useState<DailyReport | null>(null);
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [walkIn, setWalkIn] = useState({ suiteId: "", guestName: "", guestPhone: "", guests: 1, nights: 1, total: "" });
  const [walkInMsg, setWalkInMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/reservations", { cache: "no-store" });
      if (res.status === 401 || res.status === 503) {
        setAuthed(false);
        return;
      }
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      setRows(data.reservations);
      setOccupancy(data.occupancyNext30);
      setSubscribers(data.pushSubscribers ?? 0);
      setError(null);
      setAuthed(true);
      // Inventario (no bloquea el feed si falla)
      fetch("/api/admin/suites", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setSuites(d.suites))
        .catch(() => {});
      // Códigos de descuento
      fetch("/api/admin/promos", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setPromos(d.promos))
        .catch(() => {});
      // Recepción: reporte del día + estados de habitación
      fetch("/api/admin/daily-report", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setReport(d))
        .catch(() => {});
      fetch("/api/admin/rooms", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setRooms(d.rooms))
        .catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!authed) return;
    const iv = setInterval(load, 15_000);
    return () => clearInterval(iv);
  }, [authed, load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
      setPassword("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
    setRows([]);
    setAuthed(false);
  }

  async function setStatus(id: string, status: string) {
    await fetch("/api/admin/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  }

  /** Actualiza inventario de una suite (units / active / basePrice). */
  async function updateSuite(id: string, patch: Record<string, unknown>) {
    await fetch("/api/admin/suites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    fetch("/api/admin/suites", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSuites(d.suites))
      .catch(() => {});
  }

  /** Crea un código de descuento y notifica al cliente (email + push). */
  async function createPromo(e: React.FormEvent) {
    e.preventDefault();
    setPromoMsg(null);
    const res = await fetch("/api/admin/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        percent: promoForm.percent,
        maxUses: promoForm.maxUses,
        email: promoForm.email || undefined,
        note: promoForm.note || undefined,
        expiresAt: promoForm.expires || undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPromoMsg(`Error: ${data.error ?? res.status}`);
      return;
    }
    setPromoMsg(`Código ${data.promo.code} creado${data.promo.email ? " y notificado por email + push" : ""}.`);
    setPromoForm({ percent: 10, maxUses: 1, email: "", note: "", expires: "" });
    fetch("/api/admin/promos", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setPromos(d.promos))
      .catch(() => {});
  }

  async function togglePromo(id: string, active: boolean) {
    await fetch("/api/admin/promos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active }),
    });
    setPromos((prev) => prev.map((p) => (p.id === id ? { ...p, active } : p)));
  }

  /** Registra walk-in (huésped sin reserva previa) */
  async function createWalkIn(e: React.FormEvent) {
    e.preventDefault();
    setWalkInMsg(null);
    const res = await fetch("/api/admin/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        suiteId: walkIn.suiteId,
        guestName: walkIn.guestName,
        guestPhone: walkIn.guestPhone || undefined,
        guests: walkIn.guests,
        nights: walkIn.nights,
        total: walkIn.total ? Number(walkIn.total) * 100 : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setWalkInMsg(`Error: ${data.error ?? res.status}`);
      return;
    }
    setWalkInMsg(`Walk-in registrado: ${data.reservation.reference}`);
    setWalkIn({ suiteId: "", guestName: "", guestPhone: "", guests: 1, nights: 1, total: "" });
    load();
  }

  /** Check-in / check-out de recepción */
  async function checkInOut(id: string, action: "checkin" | "checkout") {
    await fetch("/api/admin/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    load();
  }

  /** Cambia el estado de housekeeping de una habitación */
  async function setRoomStatus(suiteId: string, unit: number, status: string) {
    await fetch("/api/admin/rooms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suiteId, unit, status }),
    });
    setRooms((prev) => prev.map((r) => (r.suiteId === suiteId && r.unit === unit ? { ...r, status } : r)));
  }

  async function sendPush(e: React.FormEvent) {
    e.preventDefault();
    setPushBusy(true);
    setPushResult(null);
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pushTitle,
          body: pushBody,
          guestEmail: pushEmail.trim() || undefined,
          url: "/account",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setPushResult(`Enviada a ${data.sent}/${data.attempted} dispositivos${data.failed ? ` · ${data.failed} fallidas` : ""}`);
      setPushTitle("");
      setPushBody("");
      setPushEmail("");
    } catch (err) {
      setPushResult(err instanceof Error ? err.message : "Error");
    } finally {
      setPushBusy(false);
    }
  }

  if (authed === null) {
    return <div className="mx-auto max-w-md px-6 py-32"><p className="overline">Comprobando sesión…</p></div>;
  }

  if (!authed) {
    return (
      <div className="mx-auto max-w-md px-6 py-32">
        <p className="overline mb-4">Panel del hotel</p>
        <h1 className="display text-4xl">Iniciar sesión</h1>
        {error && <p className="mt-4 border border-gold p-3 text-xs text-gold">{error}</p>}
        <form onSubmit={login} className="mt-8 space-y-4">
          <input
            type="password"
            placeholder="Contraseña del hotel"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
            required
            autoFocus
          />
          <button className="btn-gold w-full" disabled={busy}>
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
        <p className="mt-4 text-[11px] text-bone-dim">
          La sesión dura 12 horas en este navegador. Si perdió la contraseña, contacte al administrador.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-16 md:px-12">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="overline mb-3">Panel del hotel</p>
          <h1 className="display text-5xl">Reservas en tiempo real</h1>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-right">
            <p className="overline">Llegadas próximas</p>
            <p className="display text-4xl text-gold">{occupancy}</p>
          </div>
          <button
            onClick={logout}
            className="border border-line px-5 py-3 text-[10px] uppercase tracking-[0.25em] text-bone-dim transition-colors hover:border-gold hover:text-gold"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {error && <p className="mb-6 border border-gold p-4 text-sm text-gold">{error}</p>}

      {/* Reporte del día */}
      {report && (
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
          {[
            { l: "Llegadas hoy", v: report.arrivals, c: "text-gold" },
            { l: "Salidas hoy", v: report.departures, c: "text-bone" },
            { l: "En casa", v: report.inHouse, c: "text-bone" },
            { l: "Ingreso hoy", v: `S/ ${(report.revenueToday / 100).toLocaleString("es-PE")}`, c: "text-gold" },
            { l: "Ingreso del mes", v: `S/ ${(report.revenueThisMonth / 100).toLocaleString("es-PE")}`, c: "text-gold" },
            { l: "Por limpiar", v: report.roomsToClean, c: report.roomsToClean > 0 ? "text-red-400" : "text-bone" },
            {
              l: "Comisiones mes",
              v: `S/ ${(report.commissionsThisMonth / 100).toLocaleString("es-PE")}`,
              c: "text-bone-dim",
            },
          ].map((k) => (
            <div key={k.l} className="border border-line p-4">
              <p className="overline mb-2 text-[9px]">{k.l}</p>
              <p className={`display text-2xl ${k.c}`}>{k.v}</p>
            </div>
          ))}
        </div>
      )}

      <div className="overflow-x-auto border border-line">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[10px] uppercase tracking-widest text-bone-dim">
              <th className="p-4">Ref.</th>
              <th className="p-4">Suite</th>
              <th className="p-4">Huésped</th>
              <th className="p-4">Fechas</th>
              <th className="p-4">Total</th>
              <th className="p-4">Estado</th>
              <th className="p-4">Contacto</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-xs text-bone-dim">
                  Aún no hay reservas. Pruebe el flujo desde la web pública.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line transition-colors hover:bg-charcoal-2">
                <td className="p-4 text-gold">{r.reference.toUpperCase()}</td>
                <td className="p-4">{r.suite.name}</td>
                <td className="p-4">
                  {r.guestName}<br />
                  <span className="text-xs text-bone-dim">{r.guestEmail} · {r.guestPhone}</span>
                </td>
                <td className="p-4 text-xs">
                  {formatDate(r.checkIn)} → {formatDate(r.checkOut)}<br />
                  <span className="text-bone-dim">{r.guests} huéspedes</span>
                </td>
                <td className="p-4">{formatCents(r.total, r.currency)}</td>
                <td className="p-4">
                  <select value={r.status}
                    onChange={(e) => setStatus(r.id, e.target.value)}
                    className="input w-auto !py-1 text-xs">
                    {["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].map((s) => (
                      <option key={s} value={s} className="bg-charcoal">{s}</option>
                    ))}
                  </select>
                  {r.status === "PENDING" && (
                    <p className="mt-1 text-[9px] uppercase tracking-widest text-red-400">
                      {r.paymentRef ? `Voucher: ${r.paymentRef}` : "Sin voucher de pago"}
                    </p>
                  )}
                  <div className="mt-1 flex gap-1">
                    {r.status !== "CANCELLED" && !r.checkedInAt && (
                      <button
                        onClick={() => checkInOut(r.id, "checkin")}
                        className="border border-line px-2 py-0.5 text-[9px] uppercase tracking-widest text-bone-dim transition-colors hover:border-gold hover:text-gold"
                        title="Registrar llegada del huésped"
                      >
                        Entrada
                      </button>
                    )}
                    {r.checkedInAt && !r.checkedOutAt && (
                      <button
                        onClick={() => checkInOut(r.id, "checkout")}
                        className="border border-gold px-2 py-0.5 text-[9px] uppercase tracking-widest text-gold transition-colors hover:bg-gold hover:text-charcoal"
                        title="Registrar salida (marca la habitación para limpieza)"
                      >
                        Salida
                      </button>
                    )}
                    {r.checkedInAt && (
                      <span className="text-[9px] uppercase tracking-widest text-bone-dim">
                        {r.checkedOutAt ? "✔ Finalizada" : "● En casa"}
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-4">
                  <a
                    href={waLink(
                      r.guestPhone,
                      hotelToGuestMessage({
                        reference: r.reference,
                        suiteName: r.suite.name,
                        checkIn: r.checkIn,
                        checkOut: r.checkOut,
                        nights: Math.max(1, Math.round((new Date(r.checkOut).getTime() - new Date(r.checkIn).getTime()) / 86_400_000)),
                        guests: r.guests,
                        total: r.total,
                        currency: r.currency,
                        guestName: r.guestName,
                        extras: r.extras,
                      }),
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block border border-gold px-3 py-2 text-[10px] uppercase tracking-widest text-gold transition-colors hover:bg-gold hover:text-charcoal"
                    title="Abrir WhatsApp con el mensaje listo para enviar"
                  >
                    📲 Contactar
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recepción: housekeeping y walk-ins */}
      <div className="mt-12 border border-line p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="overline mb-2">Recepción</p>
            <h2 className="display text-3xl">Habitaciones y llegadas sin reserva</h2>
          </div>
          <p className="text-xs uppercase tracking-widest text-bone-dim">
            {rooms.filter((r) => r.status === "DIRTY").length} por limpiar
          </p>
        </div>

        {/* Estados de habitación */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {rooms.map((r) => (
            <div key={`${r.suiteId}-${r.unit}`} className="border border-line p-4">
              <p className="mb-2 text-sm text-bone">{r.name}</p>
              <select
                value={r.status}
                onChange={(e) => setRoomStatus(r.suiteId, r.unit, e.target.value)}
                className="input w-full !py-1 text-xs"
              >
                <option value="CLEAN" className="bg-charcoal">Limpia</option>
                <option value="DIRTY" className="bg-charcoal">Por limpiar</option>
                <option value="OCCUPIED" className="bg-charcoal">Ocupada</option>
                <option value="BLOCKED" className="bg-charcoal">Bloqueada</option>
              </select>
            </div>
          ))}
        </div>

        {/* Walk-in */}
        <form onSubmit={createWalkIn} className="mt-8 grid items-end gap-3 border-t border-line pt-6 md:grid-cols-6">
          <div className="md:col-span-6">
            <p className="overline">Walk-in · Huésped sin reserva previa</p>
          </div>
          <select
            required
            value={walkIn.suiteId}
            onChange={(e) => setWalkIn({ ...walkIn, suiteId: e.target.value })}
            className="input"
          >
            <option value="" className="bg-charcoal">Suite…</option>
            {suites.filter((s) => s.active).map((s) => (
              <option key={s.id} value={s.id} className="bg-charcoal">
                {s.name} (S/ {(s.basePrice / 100).toLocaleString("es-PE")})
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Nombre del huésped"
            value={walkIn.guestName}
            onChange={(e) => setWalkIn({ ...walkIn, guestName: e.target.value })}
            className="input"
          />
          <input
            placeholder="Teléfono (opcional)"
            value={walkIn.guestPhone}
            onChange={(e) => setWalkIn({ ...walkIn, guestPhone: e.target.value })}
            className="input"
          />
          <label className="text-[10px] uppercase tracking-widest text-bone-dim">
            Huéspedes
            <input
              type="number" min={1} required value={walkIn.guests}
              onChange={(e) => setWalkIn({ ...walkIn, guests: Number(e.target.value) })}
              className="input mt-1" />
          </label>
          <label className="text-[10px] uppercase tracking-widest text-bone-dim">
            Noches
            <input
              type="number" min={1} required value={walkIn.nights}
              onChange={(e) => setWalkIn({ ...walkIn, nights: Number(e.target.value) })}
              className="input mt-1" />
          </label>
          <input
            type="number"
            placeholder="Cobrado S/ (opcional)"
            value={walkIn.total}
            onChange={(e) => setWalkIn({ ...walkIn, total: e.target.value })}
            className="input"
          />
          <button type="submit" className="btn-gold md:col-span-2">
            Registrar walk-in
          </button>
          {walkInMsg && <p className="text-xs text-gold md:col-span-6">{walkInMsg}</p>}
        </form>
      </div>

      {/* Inventario real de suites */}
      <div className="mt-12 border border-line p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="overline mb-2">Inventario</p>
            <h2 className="display text-3xl">Suites y unidades reales</h2>
          </div>
          <p className="text-xs uppercase tracking-widest text-bone-dim">
            {suites.filter((s) => s.active).reduce((n, s) => n + Math.max(1, s.units), 0)} unidades activas
          </p>
        </div>
        <p className="mt-2 text-sm text-bone-dim">
          «Unidades» = cuántas habitaciones físicas existen de ese tipo. La suite aparece disponible mientras
          las reservas activas sean menos que sus unidades.
        </p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-widest text-bone-dim">
                <th className="py-3 pr-4">Suite</th>
                <th className="px-2 py-3">Cap.</th>
                <th className="px-2 py-3">Precio/noche (S/)</th>
                <th className="px-2 py-3">Unidades</th>
                <th className="px-2 py-3">Activa</th>
                <th className="px-2 py-3">Destacada</th>
              </tr>
            </thead>
            <tbody>
              {suites.map((s) => (
                <tr key={s.id} className="border-b border-line/60 last:border-b-0">
                  <td className="py-3 pr-4">
                    <span className="text-bone">{s.name}</span>
                    <span className="ml-2 text-[10px] text-bone-dim">{s.sizeSqm} m²</span>
                  </td>
                  <td className="px-2 py-3 text-bone-dim">{s.capacity}</td>
                  <td className="px-2 py-3">
                    <input
                      type="number"
                      min={0}
                      step={10}
                      defaultValue={s.basePrice / 100}
                      onBlur={(e) => {
                        const soles = Number(e.target.value);
                        const cents = Math.round(soles * 100);
                        if (Number.isFinite(cents) && cents !== s.basePrice) updateSuite(s.id, { basePrice: cents });
                      }}
                      className="input w-28 text-right"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <input
                      type="number"
                      min={1}
                      max={99}
                      defaultValue={s.units}
                      onBlur={(e) => {
                        const n = Number(e.target.value);
                        if (Number.isInteger(n) && n >= 1 && n !== s.units) updateSuite(s.id, { units: n });
                      }}
                      className="input w-20 text-right"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <input
                      type="checkbox"
                      checked={s.active}
                      onChange={(e) => updateSuite(s.id, { active: e.target.checked })}
                      className="size-4 accent-[#b39159]"
                    />
                  </td>
                  <td className="px-2 py-3">
                    <input
                      type="checkbox"
                      checked={s.featured}
                      onChange={(e) => updateSuite(s.id, { featured: e.target.checked })}
                      className="size-4 accent-[#b39159]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Códigos de descuento */}
      <div className="mt-12 border border-line p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="overline mb-2">Descuentos</p>
            <h2 className="display text-3xl">Códigos para clientes</h2>
          </div>
          <p className="text-xs uppercase tracking-widest text-bone-dim">
            {promos.filter((p) => p.active).length} activos
          </p>
        </div>

        <form onSubmit={createPromo} className="mt-6 grid gap-3 md:grid-cols-5">
          <label className="text-xs text-bone-dim">
            % descuento
            <input
              type="number" min={1} max={90} required value={promoForm.percent}
              onChange={(e) => setPromoForm({ ...promoForm, percent: Number(e.target.value) })}
              className="input mt-1" />
          </label>
          <label className="text-xs text-bone-dim">
            Usos máximos
            <input
              type="number" min={1} max={999} required value={promoForm.maxUses}
              onChange={(e) => setPromoForm({ ...promoForm, maxUses: Number(e.target.value) })}
              className="input mt-1" />
          </label>
          <label className="text-xs text-bone-dim md:col-span-2">
            Email del cliente (opcional → notifica por correo + push)
            <input
              type="email" value={promoForm.email}
              onChange={(e) => setPromoForm({ ...promoForm, email: e.target.value })}
              placeholder="cliente@email.com" className="input mt-1" />
          </label>
          <label className="text-xs text-bone-dim">
            Caduca el (opcional)
            <input
              type="date" value={promoForm.expires}
              onChange={(e) => setPromoForm({ ...promoForm, expires: e.target.value })}
              className="input mt-1" />
          </label>
          <label className="text-xs text-bone-dim md:col-span-3">
            Motivo / campaña (solo interno)
            <input
              value={promoForm.note}
              onChange={(e) => setPromoForm({ ...promoForm, note: e.target.value })}
              placeholder="Ej. agradecimiento por su estadía" className="input mt-1" />
          </label>
          <button type="submit" className="btn-gold md:col-span-2 md:self-end">
            Crear código y notificar
          </button>
        </form>
        {promoMsg && <p className="mt-3 text-xs text-gold">{promoMsg}</p>}

        {promos.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-widest text-bone-dim">
                  <th className="py-3 pr-4">Código</th>
                  <th className="px-2 py-3">%</th>
                  <th className="px-2 py-3">Usos</th>
                  <th className="px-2 py-3">Cliente</th>
                  <th className="px-2 py-3">Caduca</th>
                  <th className="px-2 py-3">Activo</th>
                </tr>
              </thead>
              <tbody>
                {promos.map((p) => (
                  <tr key={p.id} className="border-b border-line/60 last:border-b-0">
                    <td className="py-3 pr-4 tracking-[0.15em] text-gold">{p.code}</td>
                    <td className="px-2 py-3">{p.percent}%</td>
                    <td className="px-2 py-3 text-bone-dim">{p.usedCount}/{p.maxUses}</td>
                    <td className="px-2 py-3 max-w-[200px] truncate text-bone-dim">{p.email ?? "—"}</td>
                    <td className="px-2 py-3 text-bone-dim">
                      {p.expiresAt ? new Date(p.expiresAt).toLocaleDateString("es-PE") : "—"}
                    </td>
                    <td className="px-2 py-3">
                      <input
                        type="checkbox"
                        checked={p.active}
                        onChange={(e) => togglePromo(p.id, e.target.checked)}
                        className="size-4 accent-[#b39159]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Composer de notificaciones push */}
      <div className="mt-12 border border-line p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="overline mb-2">Notificaciones push</p>
            <h2 className="display text-3xl">Enviar aviso al dispositivo</h2>
          </div>
          <p className="text-xs uppercase tracking-widest text-bone-dim">
            {subscribers} {subscribers === 1 ? "suscriptor" : "suscriptores"}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { t: "Tu check-in está listo", b: "Le esperamos hoy a partir de las 14:00. Su suite está preparada." },
            { t: "Oferta de última hora", b: "Últimas suites con un 15% de descuento para este fin de semana. Reserve directamente." },
            { t: "Su suite está preparada", b: "Su suite está lista. El concierge le espera en recepción." },
          ].map((tpl) => (
            <button
              key={tpl.t}
              onClick={() => {
                setPushTitle(tpl.t);
                setPushBody(tpl.b);
              }}
              className="border border-line px-4 py-2 text-xs text-bone-dim transition-colors hover:border-gold hover:text-gold"
            >
              {tpl.t}
            </button>
          ))}
        </div>

        <form onSubmit={sendPush} className="mt-6 grid gap-4 md:grid-cols-2">
          <input placeholder="Título" required value={pushTitle}
            onChange={(e) => setPushTitle(e.target.value)} className="input" />
          <input placeholder="Email del huésped (vacío = todos)" value={pushEmail}
            onChange={(e) => setPushEmail(e.target.value)} className="input" />
          <textarea placeholder="Mensaje" required rows={2} value={pushBody}
            onChange={(e) => setPushBody(e.target.value)} className="input md:col-span-2" />
          <div className="flex items-center gap-4 md:col-span-2">
            <button type="submit" disabled={pushBusy} className="btn-gold disabled:opacity-40">
              {pushBusy ? "Enviando…" : "Enviar notificación"}
            </button>
            {pushResult && <p className="text-xs uppercase tracking-widest text-gold">{pushResult}</p>}
          </div>
        </form>
        <p className="mt-4 text-[11px] text-bone-dim">
          Automático: cada día a las 09:00 se envía «Tu check-in está listo» a las llegadas del día.
          Manual: use este formulario para campañas, ofertas de última hora o avisos puntuales.
        </p>
      </div>
    </div>
  );
}
