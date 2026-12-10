"use client";

import { useCallback, useEffect, useState } from "react";
import { formatCents, formatDate } from "@/lib/utils";

interface ResRow {
  id: string;
  reference: string;
  status: string;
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

/**
 * Panel de administración en tiempo real.
 * Se refresca cada 15 s y permite cambiar el estado de las reservas.
 * (Autenticación simple por ADMIN_TOKEN; sustituir por sesión real en producción.)
 */
export default function AdminPage() {
  const [rows, setRows] = useState<ResRow[]>([]);
  const [occupancy, setOccupancy] = useState(0);
  const [subscribers, setSubscribers] = useState(0);
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Composer de notificaciones
  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [pushEmail, setPushEmail] = useState("");
  const [pushResult, setPushResult] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  const load = useCallback(async (t: string) => {
    try {
      const res = await fetch("/api/admin/reservations", {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (!res.ok) throw new Error(res.status === 401 ? "Token incorrecto" : `Error ${res.status}`);
      const data = await res.json();
      setRows(data.reservations);
      setOccupancy(data.occupancyNext30);
      setSubscribers(data.pushSubscribers ?? 0);
      setError(null);
    } catch (err) {
      if (err instanceof Error && err.message === "Token incorrecto") {
        sessionStorage.removeItem("admin-token");
        setToken("");
      }
      setError(err instanceof Error ? err.message : "Error");
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("admin-token");
    if (!saved) return;
    setToken(saved);
    const iv = setInterval(() => load(saved), 15_000);
    load(saved);
    return () => clearInterval(iv);
  }, [load]);

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-6 py-32">
        <p className="overline mb-4">Administración</p>
        <h1 className="display text-4xl">Acceso del hotel</h1>
        {error && <p className="mt-4 border border-gold p-3 text-xs text-gold">{error}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = tokenInput.trim();
            sessionStorage.setItem("admin-token", clean);
            setToken(clean);
            load(clean);
          }}
          className="mt-8 space-y-4"
        >
          <input type="password" placeholder="ADMIN_TOKEN" value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)} className="input" required />
          <button className="btn-gold w-full">Entrar</button>
        </form>
      </div>
    );
  }

  async function setStatus(id: string, status: string) {
    await fetch("/api/admin/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, status }),
    });
    load(token);
  }

  async function sendPush(e: React.FormEvent) {
    e.preventDefault();
    setPushBusy(true);
    setPushResult(null);
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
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

  return (
    <div className="mx-auto max-w-7xl px-6 py-16 md:px-12">
      <div className="mb-10 flex items-end justify-between">
        <div>
          <p className="overline mb-3">Panel del hotel</p>
          <h1 className="display text-5xl">Reservas en tiempo real</h1>
        </div>
        <div className="text-right">
          <p className="overline">Llegadas próximas</p>
          <p className="display text-4xl text-gold">{occupancy}</p>
        </div>
      </div>

      {error && <p className="border border-gold p-4 text-sm text-gold">{error} — revise el token.</p>}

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
            </tr>
          </thead>
          <tbody>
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Composer de notificaciones push */}
      <div className="mt-12 border border-line p-8">
        <div className="flex items-baseline justify-between">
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
            { t: "Su suite está preparada", b: "La Suite Horizonte está lista. El concierge le espera en recepción." },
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

      <p className="mt-6 text-xs text-bone-dim">
        Gestión de inventario de suites: edite suites y bloquee fechas directamente en la base de
        datos (modelos <code className="text-gold">Suite</code> e <code className="text-gold">InventoryBlock</code>) o desde un CMS.
        Envío de push: <code className="text-gold">POST /api/push/send</code> con Bearer ADMIN_TOKEN.
      </p>
    </div>
  );
}
