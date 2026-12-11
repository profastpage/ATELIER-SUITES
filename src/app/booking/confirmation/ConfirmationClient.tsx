"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import PushSubscribe from "@/components/PushSubscribe";
import ReservationPass from "@/components/ReservationPass";
import InstallApp from "@/components/InstallApp";
import { formatCents, formatDate } from "@/lib/utils";
import { guestToHotelMessage, waLink } from "@/lib/whatsapp-templates";
import { dict, dateLocale, type Lang } from "@/lib/i18n";
import { brand } from "@/config/brand";

interface ResData {
  reference: string;
  status: string;
  suiteName: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  total: number;
  discount: number;
  finalTotal: number;
  promoCode: string | null;
  currency: string;
  extras: { name: string; quantity: number; unitPrice: number }[];
  loyaltyCoupon?: { code: string; percent: number } | null;
}

export default function ConfirmationClient({ lang = "es" }: { lang?: Lang }) {
  const d = dict[lang];
  const locale = dateLocale(lang);
  const router = useRouter();
  const search = useSearchParams();
  const ref = search.get("ref");
  const [res, setRes] = useState<ResData | null>(null);
  const [error, setError] = useState(false);
  const [guestEmail, setGuestEmail] = useState<string | undefined>(undefined);
  const [lookup, setLookup] = useState("");
  const [copied, setCopied] = useState(false);
  // Cupón de fidelización copiado
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  // Pago del adelanto (reservas PENDING)
  const [payRef, setPayRef] = useState("");
  const [payMsg, setPayMsg] = useState<string | null>(null);
  const [payBusy, setPayBusy] = useState(false);

  /** Copia el código de reserva o el cupón de fidelización al portapapeles */
  function copyText(value: string, done: () => void) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).then(done).catch(done);
    } else {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      done();
    }
  }

  function copyReference() {
    if (!res) return;
    copyText(res.reference.toUpperCase(), () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function copyCoupon() {
    if (!res?.loyaltyCoupon) return;
    copyText(res.loyaltyCoupon.code, () => {
      setCopiedCoupon(true);
      setTimeout(() => setCopiedCoupon(false), 2000);
    });
  }

  useEffect(() => {
    if (!ref) return;
    fetch(`/api/reservations?ref=${ref}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => setRes(data.reservation))
      .catch(() => setError(true));
  }, [ref]);

  /* Email del huésped guardado al reservar: vincula los avisos push a su reserva */
  useEffect(() => {
    if (!res) return;
    try {
      setGuestEmail(sessionStorage.getItem(`res-email:${res.reference}`) ?? undefined);
    } catch {
      setGuestEmail(undefined);
    }
  }, [res]);

  const waLinkHref = useMemo(() => {
    if (!res) return "";
    const message = guestToHotelMessage({
      reference: res.reference,
      suiteName: res.suiteName,
      checkIn: res.checkIn,
      checkOut: res.checkOut,
      nights: res.nights,
      guests: res.guests,
      total: res.total,
      currency: res.currency,
      lang,
    });
    return waLink(brand.whatsappDigits, message);
  }, [res, lang]);

  /** Registra el N° de operación del adelanto (reservas PENDING) */
  async function submitPaymentRef(e: React.FormEvent) {
    e.preventDefault();
    setPayBusy(true);
    setPayMsg(null);
    try {
      const res2 = await fetch("/api/reservations/payment", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: res!.reference, paymentRef: payRef.trim() }),
      });
      const data = await res2.json().catch(() => ({}));
      if (!res2.ok) throw new Error(data.error ?? "Error");
      setPayMsg(data.message ?? "Pago registrado");
      setPayRef("");
    } catch (err) {
      setPayMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setPayBusy(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-32">
        <p className="overline mb-4">{d.cError}</p>
        <h1 className="display text-5xl">{d.cNotFound}</h1>
        <Link href="/" className="btn-ghost mt-10 inline-block">
          {d.cBackHome}
        </Link>
      </div>
    );
  }

  /* Sin referencia: formulario para consultar una reserva */
  if (!ref) {
    return (
      <div className="mx-auto max-w-md px-6 py-32">
        <p className="overline mb-4">{d.cMyBookings}</p>
        <h1 className="display text-4xl md:text-5xl">{d.cLookupTitle}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = lookup.trim().toUpperCase();
            if (clean) router.push(`/booking/confirmation?ref=${encodeURIComponent(clean)}`);
          }}
          className="mt-8 space-y-4"
        >
          <input
            required
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder={d.cRefPlaceholder}
            className="input uppercase tracking-widest"
          />
          <button type="submit" className="btn-gold w-full">
            {d.cRefButton}
          </button>
        </form>
        <Link href="/account" className="btn-ghost mt-4 inline-block w-full text-center">
          {d.cBackHome}
        </Link>
      </div>
    );
  }

  if (!res) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-32">
        <p className="overline">{d.cLoading}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-20 md:py-32">
      <p className="overline mb-4">{d.cConfirmed}</p>
      <h1 className="display text-5xl leading-tight md:text-7xl">
        {d.cWelcome}
        <br />
        {res.guestName.split(" ")[0]}.
      </h1>
      <p className="mt-6 max-w-md text-sm leading-loose text-bone-dim">{d.cSent}</p>

      <div className="mt-12 border border-line">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
          <p className="overline">{d.cRef}</p>
          <div className="flex items-center gap-3">
            <p className="min-w-0 break-all text-sm tracking-[0.2em] text-gold">{res.reference.toUpperCase()}</p>
            <button
              type="button"
              onClick={copyReference}
              className="border border-gold px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-gold transition-colors hover:bg-gold hover:text-charcoal"
            >
              {copied ? d.cCopied : d.cCopy}
            </button>
          </div>
        </div>
        <div className="grid gap-6 px-6 py-8 md:grid-cols-2">
          <div>
            <p className="overline mb-2">{d.cSuite}</p>
            <p className="display text-2xl">{res.suiteName}</p>
          </div>
          <div>
            <p className="overline mb-2">{d.cDates}</p>
            <p className="text-sm">
              {formatDate(res.checkIn, locale)} → {formatDate(res.checkOut, locale)}
            </p>
            <p className="mt-1 text-xs text-bone-dim">{d.cNightsGuests(res.nights, res.guests)}</p>
          </div>
          {res.extras.length > 0 && (
            <div className="md:col-span-2">
              <p className="overline mb-2">{d.cExtras}</p>
              <ul className="text-sm text-bone-dim">
                {res.extras.map((e) => (
                  <li key={e.name} className="flex justify-between gap-4 border-b border-line/60 py-1 last:border-b-0">
                    <span>
                      · {e.name} × {e.quantity}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatCents(e.unitPrice, res.currency, locale)} × {e.quantity} ={" "}
                      <span className="text-bone">
                        {formatCents(e.unitPrice * e.quantity, res.currency, locale)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-4 md:col-span-2">
            <span className="overline">{d.cTotal}</span>
            <span className="text-right">
              {res.discount > 0 && (
                <>
                  <span className="mr-2 text-sm text-red-400">
                    − {formatCents(res.discount, res.currency, locale)}
                  </span>
                  <span className="text-xs text-bone-dim line-through">
                    {formatCents(res.total, res.currency, locale)}
                  </span>
                </>
              )}
              <span className="text-lg text-gold">
                {formatCents(res.finalTotal ?? res.total, res.currency, locale)}
              </span>
            </span>
          </div>
          {res.discount > 0 && res.promoCode && (
            <p className="px-6 pb-6 text-xs text-bone-dim md:col-span-2">
              {lang === "en" ? "Discount applied" : "Descuento aplicado"}: <span className="tracking-widest text-gold">{res.promoCode}</span>
            </p>
          )}
        </div>
      </div>

      {/* Cupón de fidelización: regalo para la próxima visita */}
      {res.loyaltyCoupon && (
        <div className="mt-8 border border-gold p-8">
          <p className="overline mb-3">{d.lTitle}</p>
          <h2 className="display text-2xl">{d.lBody(res.loyaltyCoupon.percent)}</h2>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <p className="border border-gold bg-charcoal-2 px-6 py-3 text-base tracking-[0.25em] text-gold">
              {res.loyaltyCoupon.code}
            </p>
            <button
              type="button"
              onClick={copyCoupon}
              className="border border-gold px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-gold transition-colors hover:bg-gold hover:text-charcoal"
            >
              {copiedCoupon ? d.lCopied : d.lCopy}
            </button>
          </div>
        </div>
      )}

      {/* Adelanto pendiente: instrucciones + registro del N° de operación */}
      {res.status === "PENDING" && (
        <div className="mt-8 border border-gold p-8">
          <p className="overline mb-3">{lang === "en" ? "PENDING PAYMENT" : "PAGO PENDIENTE"}</p>
          <h2 className="display text-2xl">
            {lang === "en"
              ? `Reserve your stay with a S/ ${(brand.payment.deposit / 100).toFixed(0)} deposit`
              : `Asegure su estancia con un adelanto de S/ ${(brand.payment.deposit / 100).toFixed(0)}`}
          </h2>
          <p className="mt-3 text-sm text-bone-dim">
            {lang === "en"
              ? "Transfer the deposit and register the operation number below. The hotel will confirm your booking."
              : "Transfiera el adelanto y registre el número de operación abajo. El hotel confirmará su reserva."}
          </p>
          <div className="mt-4 space-y-1 text-sm">
            {brand.payment.yape && (
              <p>· Yape / Plin: <span className="tracking-wider text-gold">{brand.payment.yape}</span></p>
            )}
            {brand.payment.account && (
              <p>· {lang === "en" ? "Bank account" : "Cuenta bancaria"}: <span className="text-gold">{brand.payment.account}</span></p>
            )}
            {brand.payment.holder && (
              <p>· {lang === "en" ? "Holder" : "Titular"}: {brand.payment.holder}</p>
            )}
            <p className="text-bone-dim">
              · {lang === "en" ? "Reference" : "Referencia"}: {res.reference.toUpperCase()}
            </p>
          </div>
          <form onSubmit={submitPaymentRef} className="mt-5 flex flex-wrap gap-3">
            <input
              required
              minLength={4}
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder={lang === "en" ? "Operation number" : "N° de operación"}
              className="input flex-1"
            />
            <button type="submit" disabled={payBusy} className="btn-gold">
              {payBusy ? "…" : lang === "en" ? "I already paid" : "Ya pagué"}
            </button>
          </form>
          {payMsg && <p className="mt-2 text-xs text-gold">{payMsg}</p>}
        </div>
      )}

      <div className="mt-12 border border-line p-8">
        <p className="overline mb-3">{d.cNotifTitle}</p>
        <p className="mb-6 text-sm text-bone-dim">{d.cNotifBody}</p>
        <PushSubscribe guestEmail={guestEmail} lang={lang} />
      </div>

      <div className="mt-8">
        <InstallApp lang={lang} />
      </div>

      <div className="mt-12 flex flex-wrap gap-4">
        <a href={waLinkHref} className="btn-gold">
          {d.cWaButton}
        </a>
        <Link href="/account" className="btn-ghost">
          {d.cMyBookings}
        </Link>
        <Link href="/" className="btn-ghost">
          {d.cBackHome}
        </Link>
      </div>

      <ReservationPass res={res} lang={lang} loyalty={res.loyaltyCoupon} />
    </div>
  );
}
