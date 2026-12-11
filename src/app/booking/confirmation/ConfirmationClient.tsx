"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import PushSubscribe from "@/components/PushSubscribe";
import ReservationPass from "@/components/ReservationPass";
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

  function copyReference() {
    if (!res) return;
    const code = res.reference.toUpperCase();
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(done);
    } else {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      done();
    }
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

      <div className="mt-12 border border-line p-8">
        <p className="overline mb-3">{d.cNotifTitle}</p>
        <p className="mb-6 text-sm text-bone-dim">{d.cNotifBody}</p>
        <PushSubscribe guestEmail={guestEmail} lang={lang} />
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

      <ReservationPass res={res} lang={lang} />
    </div>
  );
}
