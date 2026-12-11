"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatCents, nightsBetween } from "@/lib/utils";
import { dict, dateLocale, type Lang } from "@/lib/i18n";
import { COUNTRIES, normalizeNational, validateNational } from "@/lib/phone";

interface SuiteLite {
  id: string;
  name: string;
  capacity: number;
  basePrice: number;
  currency: string;
}
interface ExtraLite {
  id: string;
  name: string;
  description: string;
  unitPrice: number;
  category: string;
}

type Availability = "idle" | "checking" | "free" | "busy";

export default function SuiteBookingPanel({
  suite,
  extras,
  initial,
  lang = "es",
}: {
  suite: SuiteLite;
  extras: ExtraLite[];
  initial: { checkIn?: string; checkOut?: string; guests?: number };
  lang?: Lang;
}) {
  const d = dict[lang];
  const locale = dateLocale(lang);
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(initial.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(initial.checkOut ?? "");
  const [guests, setGuests] = useState(Math.min(initial.guests || 2, suite.capacity));
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [step, setStep] = useState<"dates" | "guest">("dates");
  const [availability, setAvailability] = useState<Availability>("idle");
  const [guest, setGuest] = useState({ name: "", email: "", phone: "", notes: "" });
  const [dial, setDial] = useState("51"); // Perú por defecto
  const [showExtras, setShowExtras] = useState(false);
  const phoneCheck = validateNational(normalizeNational(guest.phone, dial), dial);
  const phoneValid = phoneCheck.ok;
  const phoneError =
    guest.phone && !phoneValid
      ? lang === "en"
        ? `Enter a complete number: ${phoneCheck.expected?.join(" or ") ?? "6–14"} digits for +${dial}`
        : `Número incompleto: ${phoneCheck.expected?.join(" o ") ?? "6–14"} dígitos para +${dial}`
      : null;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Franja de disponibilidad por día (próximos 14 días de ESTA suite)
  const [daySlots, setDaySlots] = useState<{ date: string; available: number; total: number }[]>([]);
  // Selección por toques en la franja: 1er toque = entrada, 2º toque = salida
  const [pickMode, setPickMode] = useState<"in" | "out">("in");

  useEffect(() => {
    fetch(`/api/availability/calendar?suiteId=${suite.id}`)
      .then((r) => r.json())
      .then((d) => setDaySlots((d.slots ?? []).slice(0, 14)))
      .catch(() => setDaySlots([]));
  }, [suite.id]);

  /** Fecha local en formato YYYY-MM-DD (evita el desfase UTC en Lima). */
  const isoDay = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const today = isoDay(new Date());
  const inRef = useRef<HTMLInputElement>(null);
  const outRef = useRef<HTMLInputElement>(null);
  const guestRef = useRef<HTMLSelectElement>(null);

  /** Abre el calendario nativo desde cualquier punto del campo */
  function openPicker(el: HTMLInputElement | null) {
    if (!el) return;
    el.focus();
    try {
      el.showPicker?.();
    } catch {
      /* fallback: input enfocado */
    }
  }

  const nights = useMemo(
    () => (checkIn && checkOut ? nightsBetween(new Date(checkIn), new Date(checkOut)) : 0),
    [checkIn, checkOut],
  );
  const roomTotal = suite.basePrice * nights;
  const extrasTotal = Object.entries(selected).reduce((sum, [id, qty]) => {
    const e = extras.find((x) => x.id === id);
    return e ? sum + e.unitPrice * qty : sum;
  }, 0);
  const total = roomTotal + extrasTotal;
  const avgNight = nights > 0 ? Math.round(roomTotal / nights) : suite.basePrice;
  // Código de descuento
  const [promoInput, setPromoInput] = useState("");
  const [promoInfo, setPromoInfo] = useState<{ percent: number } | null>(null);
  const [promoState, setPromoState] = useState<"idle" | "valid" | "invalid">("idle");
  const discount = promoState === "valid" && promoInfo ? Math.round((roomTotal * promoInfo.percent) / 100) : 0;

  async function validatePromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoState("idle");
      setPromoInfo(null);
      return;
    }
    try {
      const res = await fetch(`/api/promo?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (data.valid) {
        setPromoInfo({ percent: data.percent });
        setPromoState("valid");
      } else {
        setPromoInfo(null);
        setPromoState("invalid");
      }
    } catch {
      setPromoInfo(null);
      setPromoState("invalid");
    }
  }

  /* Disponibilidad REAL: consulta el API al cambiar fechas o huéspedes */
  useEffect(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setAvailability("idle");
      return;
    }
    const ctrl = new AbortController();
    setAvailability("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`,
          { signal: ctrl.signal },
        );
        const data = await res.json();
        if (!res.ok) throw new Error();
        const free = (data.suites as { id: string }[]).some((s) => s.id === suite.id);
        setAvailability(free ? "free" : "busy");
      } catch {
        if (!ctrl.signal.aborted) setAvailability("idle");
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [checkIn, checkOut, guests, suite.id]);

  function updateCheckIn(value: string) {
    setCheckIn(value);
    if (!value) return;
    if (!checkOut || checkOut <= value) {
      // Mínimo 1 noche: la salida se sugiere al día siguiente
      const d2 = new Date(`${value}T12:00:00`);
      d2.setDate(d2.getDate() + 1);
      setCheckOut(isoDay(d2));
    }
  }

  /**
   * Selección desde la franja de 14 días (disponibilidad REAL de la BD):
   * 1er toque → fecha de entrada; 2º toque (posterior) → fecha de salida.
   * Los días completos (0 unidades libres) permanecen deshabilitados.
   */
  function pickDay(date: string) {
    if (pickMode === "out" && date > checkIn) {
      setCheckOut(date);
      setPickMode("in");
    } else {
      updateCheckIn(date); // nueva entrada (sugiere salida al día siguiente)
      setPickMode("out");
    }
  }

  function toggleExtra(id: string) {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = 1;
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!phoneValid) {
      setError(phoneError ?? (lang === "en" ? "Invalid phone number" : "Número de WhatsApp incompleto"));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          suiteId: suite.id,
          guestName: guest.name,
          guestEmail: guest.email,
          guestPhone: `+${dial}${normalizeNational(guest.phone, dial)}`,
          checkIn: new Date(checkIn).toISOString(),
          checkOut: new Date(checkOut).toISOString(),
          guests,
          extras: Object.entries(selected).map(([extraId, quantity]) => ({ extraId, quantity })),
          notes: guest.notes || undefined,
          promoCode: promoState === "valid" ? promoInput.trim().toUpperCase() : undefined,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error");
      // Vincula la suscripción push del huésped a su email (avisos de check-in)
      try {
        sessionStorage.setItem(`res-email:${data.reservation.reference}`, guest.email);
      } catch {
        /* almacenamiento no disponible */
      }
      // La confirmación redirige automáticamente al WhatsApp del hotel
      router.push(`/booking/confirmation?ref=${data.reservation.reference}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : lang === "en" ? "Unexpected error" : "Error inesperado",
      );
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "input [color-scheme:dark]";
  const canContinue = availability === "free";
  const fmtDay = (iso: string) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short" });

  return (
    <div>
      <p className="overline mb-2">{d.bDirect}</p>
      <p className="display text-3xl">{suite.name}</p>
      <p className="mt-2 text-sm text-bone-dim">
        {formatCents(suite.basePrice, suite.currency, locale)}{" "}
        <span className="text-bone-dim/70">{d.bPerNight}</span>
        <span className="text-bone-dim/70"> · {d.bUpToGuests(suite.capacity)}</span>
      </p>

      {/* Indicador de pasos */}
      <div className="mt-6 flex items-center gap-3 text-[10px] uppercase tracking-[0.25em]">
        <span className={step === "dates" ? "text-gold" : "text-bone-dim"}>01 {d.bStepDates}</span>
        <span className="h-px flex-1 bg-line" />
        <span className={step === "guest" ? "text-gold" : "text-bone-dim"}>02 {d.bStepData}</span>
        <span className="h-px flex-1 bg-line" />
        <span className="text-bone-dim">03 {d.bStepConfirm}</span>
      </div>

      {step === "dates" ? (
        <div className="mt-7 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <label className="group block cursor-pointer" onClick={() => openPicker(inRef.current)}>
              <span className="overline mb-2 block">{d.bCheckIn}</span>
              <input
                ref={inRef}
                type="date"
                required
                value={checkIn}
                min={today}
                onClick={(e) => {
                  e.stopPropagation();
                  openPicker(e.currentTarget);
                }}
                onChange={(e) => updateCheckIn(e.target.value)}
                className={inputCls + " cursor-pointer"}
              />
            </label>
            <label className="group block cursor-pointer" onClick={() => openPicker(outRef.current)}>
              <span className="overline mb-2 block">{d.bCheckOut}</span>
              <input
                ref={outRef}
                type="date"
                required
                value={checkOut}
                min={checkIn || today}
                onClick={(e) => {
                  e.stopPropagation();
                  openPicker(e.currentTarget);
                }}
                onChange={(e) => setCheckOut(e.target.value)}
                className={inputCls + " cursor-pointer"}
              />
            </label>
          </div>
          <label className="block cursor-pointer" onClick={() => guestRef.current?.focus()}>
            <span className="overline mb-2 block">{d.bGuests}</span>
            <select
              ref={guestRef}
              value={guests}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setGuests(Number(e.target.value))}
              className={inputCls + " cursor-pointer"}
            >
              {Array.from({ length: suite.capacity }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n} className="bg-charcoal">
                  {n} {d.guestWord(n)}
                </option>
              ))}
            </select>
          </label>

          {availability !== "idle" && (
            <p
              className={`flex items-center gap-2 text-xs uppercase tracking-widest ${
                availability === "busy" ? "text-red-400" : "text-gold"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${availability === "busy" ? "bg-red-400" : "bg-gold"}`} />
              {availability === "checking" && d.bChecking}
              {availability === "free" && d.bAvailable}
              {availability === "busy" && d.bUnavailable}
            </p>
          )}

          {/* Franja de los próximos 14 días: días clickeables con disponibilidad real de la BD */}
          {daySlots.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="overline mb-2">{lang === "en" ? "Next 14 days" : "Próximos 14 días"}</p>
              <div className="grid grid-cols-7 gap-1">
                {daySlots.map((slot) => {
                  const day = new Date(`${slot.date}T12:00:00`);
                  const full = slot.available === 0;
                  const isEdge = slot.date === checkIn || slot.date === checkOut;
                  const inRange = Boolean(
                    checkIn && checkOut && slot.date >= checkIn && slot.date <= checkOut,
                  );
                  return (
                    <button
                      key={slot.date}
                      type="button"
                      disabled={full}
                      onClick={() => pickDay(slot.date)}
                      title={
                        full
                          ? lang === "en" ? "Fully booked" : "Completo"
                          : `${slot.available} ${lang === "en" ? "free" : "libres"}`
                      }
                      className={`border px-1 py-2 text-center transition-colors ${
                        full
                          ? "cursor-not-allowed border-line bg-charcoal-2 opacity-50"
                          : isEdge
                            ? "border-gold bg-gold/15"
                            : inRange
                              ? "border-gold/60"
                              : "border-line hover:border-gold"
                      }`}
                    >
                      <p
                        className={`text-[9px] uppercase ${
                          full ? "text-bone-dim line-through" : isEdge ? "text-gold" : "text-bone-dim"
                        }`}
                      >
                        {day.toLocaleDateString(locale, { weekday: "narrow" })}
                      </p>
                      <p className={`text-xs ${full ? "text-red-400" : "text-bone"}`}>{day.getDate()}</p>
                      <p className={`text-[9px] ${full ? "text-red-400/80" : "text-gold"}`}>
                        {full ? (lang === "en" ? "Full" : "Lleno") : slot.available}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-center text-[9px] uppercase tracking-widest text-bone-dim">
                {lang === "en" ? "Tap a day to choose check-in, then check-out" : "Toque un día para elegir entrada y luego salida"}
              </p>
            </div>
          )}

          {nights > 0 && (
            <div className="border-t border-line pt-4 text-sm">
              <div className="flex justify-between py-1 text-bone-dim">
                <span>
                  {formatCents(suite.basePrice, suite.currency, locale)} × {nights} {d.night(nights)}
                </span>
                <span>{formatCents(roomTotal, suite.currency, locale)}</span>
              </div>
              {Object.entries(selected).map(([id, qty]) => {
                const e = extras.find((x) => x.id === id);
                if (!e) return null;
                return (
                  <div key={id} className="flex justify-between py-1 text-bone-dim">
                    <span>
                      {e.name} × {qty}
                    </span>
                    <span className="tabular-nums">
                      {formatCents(e.unitPrice * qty, suite.currency, locale)}
                    </span>
                  </div>
                );
              })}
              <div className="mt-3 flex justify-between border-t border-line pt-3 text-base">
                <span>{d.bTotal}</span>
                <span className="text-gold">{formatCents(total, suite.currency, locale)}</span>
              </div>
              <p className="mt-2 text-[10px] uppercase tracking-widest text-bone-dim">
                {d.bTaxes(formatCents(avgNight, suite.currency, locale))}
              </p>
            </div>
          )}

          <button
            disabled={!canContinue}
            onClick={() => setStep("guest")}
            className="btn-gold w-full disabled:opacity-40"
          >
            {availability === "checking" ? d.bVerifying : d.bContinue}
          </button>
          {!checkIn || !checkOut ? (
            <p className="text-center text-[10px] uppercase tracking-widest text-bone-dim">{d.bPickDates}</p>
          ) : null}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-7 space-y-5">
          <button
            type="button"
            onClick={() => setStep("dates")}
            className="flex w-full items-center justify-between border border-line px-4 py-3 text-left text-xs text-bone-dim transition-colors hover:border-gold"
          >
            <span>
              {fmtDay(checkIn)} → {fmtDay(checkOut)} · {nights} {d.night(nights)} · {guests} {d.guestWord(guests)}
            </span>
            <span className="text-gold uppercase tracking-widest">{d.bChange}</span>
          </button>

          <div>
            <button
              type="button"
              onClick={() => setShowExtras((v) => !v)}
              className="flex w-full items-center justify-between border border-line px-4 py-3 text-left transition-colors hover:border-gold"
            >
              <span className="text-xs uppercase tracking-widest text-bone-dim">
                {d.bCompleteStay}{" "}
                <span className="text-gold">
                  ({Object.keys(selected).length > 0 ? `${Object.keys(selected).length} ${lang === "en" ? "added" : "añadidos"}` : lang === "en" ? "optional" : "opcional"})
                </span>
              </span>
              <span className="text-gold">{showExtras ? "−" : "+"}</span>
            </button>
            {showExtras && (
              <div className="mt-3 space-y-2">
              {extras.map((e) => {
                const qty = selected[e.id];
                return (
                  <div key={e.id} className={`border p-4 transition-colors ${qty ? "border-gold" : "border-line"}`}>
                    <div className="flex items-start justify-between gap-4">
                      <button type="button" onClick={() => toggleExtra(e.id)} className="text-left">
                        <p className="text-sm">{e.name}</p>
                        <p className="mt-1 text-xs text-bone-dim">{e.description}</p>
                        <p className="mt-1 text-xs text-gold">
                          {formatCents(e.unitPrice, suite.currency, locale)}
                        </p>
                      </button>
                      {qty && (
                        <select
                          value={qty}
                          onChange={(ev) => setSelected((p) => ({ ...p, [e.id]: Number(ev.target.value) }))}
                          className="input w-16 !px-2 !py-1 text-center text-xs"
                        >
                          {[1, 2, 3, 4].map((n) => (
                            <option key={n} value={n} className="bg-charcoal">
                              ×{n}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-line pt-5">
            <input
              required
              placeholder={d.bGuestName}
              value={guest.name}
              onChange={(e) => setGuest({ ...guest, name: e.target.value })}
              className={inputCls}
            />
            <input
              required
              type="email"
              placeholder={d.bEmail}
              value={guest.email}
              onChange={(e) => setGuest({ ...guest, email: e.target.value })}
              className={inputCls}
            />
            <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
              <select
                aria-label={lang === "en" ? "Country code" : "Prefijo de país"}
                value={dial}
                onChange={(e) => {
                  const nd = e.target.value;
                  setGuest((g) => ({ ...g, phone: normalizeNational(g.phone, dial) }));
                  setDial(nd);
                }}
                className={`${inputCls} shrink-0 cursor-pointer`}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.dial} className="bg-charcoal">
                    {c.flag} +{c.dial}
                  </option>
                ))}
              </select>
              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder={d.bPhone}
                value={guest.phone}
                onChange={(e) => setGuest({ ...guest, phone: normalizeNational(e.target.value, dial) })}
                className={inputCls}
              />
            </div>
            <p className="text-[10px] leading-relaxed text-bone-dim">
              {phoneError ? (
                <span className="text-red-400">{phoneError}</span>
              ) : lang === "en" ? (
                "We use your WhatsApp only to welcome you and coordinate your arrival."
              ) : (
                "Usamos su WhatsApp solo para darle la bienvenida y coordinar su llegada."
              )}
            </p>
            <textarea
              placeholder={d.bNotes}
              rows={2}
              value={guest.notes}
              onChange={(e) => setGuest({ ...guest, notes: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="border-t border-line pt-4 text-sm">
            <div className="flex justify-between py-1 text-bone-dim">
              <span>
                {suite.name} · {nights} {d.night(nights)}
              </span>
              <span className="tabular-nums">{formatCents(roomTotal, suite.currency, locale)}</span>
            </div>
            {Object.entries(selected).map(([id, qty]) => {
              const e = extras.find((x) => x.id === id);
              if (!e) return null;
              return (
                <div key={id} className="flex justify-between py-1 text-bone-dim">
                  <span>
                    {e.name} × {qty}
                  </span>
                  <span className="tabular-nums">
                    {formatCents(e.unitPrice * qty, suite.currency, locale)}
                  </span>
                </div>
              );
            })}

            {/* Código de descuento con validación en vivo */}
            <div className="mt-3 flex gap-2">
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                onBlur={validatePromo}
                placeholder={lang === "en" ? "Discount code" : "Código de descuento"}
                className="input flex-1 uppercase tracking-widest"
              />
              <button
                type="button"
                onClick={validatePromo}
                className="border border-line px-3 text-[10px] uppercase tracking-widest text-bone-dim transition-colors hover:border-gold hover:text-gold"
              >
                {lang === "en" ? "Apply" : "Aplicar"}
              </button>
            </div>
            {promoState === "valid" && promoInfo && (
              <p className="mt-1 text-xs text-gold">
                ✓ {promoInfo.percent}% {lang === "en" ? "off the room rate" : "de descuento en el alojamiento"}
              </p>
            )}
            {promoState === "invalid" && (
              <p className="mt-1 text-xs text-red-400">
                {lang === "en" ? "Invalid or expired code." : "Código no válido o expirado."}
              </p>
            )}
            {promoState === "valid" && promoInfo && (
              <div className="flex justify-between py-1 text-bone-dim">
                <span>
                  {lang === "en" ? "Discount" : "Descuento"} ({promoInfo.percent}%)
                </span>
                <span className="tabular-nums text-gold">
                  − {formatCents(discount, suite.currency, locale)}
                </span>
              </div>
            )}

            <div className="mt-3 flex justify-between border-t border-line pt-3 text-base">
              <span>{d.bTotal}</span>
              <span className="text-gold">
                {formatCents(total - discount, suite.currency, locale)}
                {discount > 0 && (
                  <span className="ml-2 text-xs text-bone-dim line-through">
                    {formatCents(total, suite.currency, locale)}
                  </span>
                )}
              </span>
            </div>
          </div>

          {error && <p className="border border-gold bg-gold/10 p-3 text-xs text-gold">{error}</p>}

          <div className="flex gap-3">
            <button type="button" onClick={() => setStep("dates")} className="btn-ghost flex-1">
              {d.bBack}
            </button>
            <button type="submit" disabled={busy} className="btn-gold flex-[2] disabled:opacity-40">
              {busy ? d.bConfirming : d.bConfirm}
            </button>
          </div>
          <p className="text-center text-[10px] uppercase tracking-widest text-bone-dim">{d.bFooter}</p>
        </form>
      )}
    </div>
  );
}
