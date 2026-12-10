import Link from "next/link";
import Image from "next/image";
import { findAvailableSuites } from "@/lib/availability";
import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/utils";
import AvailabilityCalendar from "@/components/AvailabilityCalendar";
import BookingSearch from "@/components/BookingSearch";
import { getLang } from "@/lib/i18n-server";
import { dict, dateLocale } from "@/lib/i18n";
import { suiteText } from "@/config/suite-i18n";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }>;
}

export default async function SuitesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const lang = await getLang();
  const d = dict[lang];
  const locale = dateLocale(lang);
  const guests = Number(sp.guests ?? 2);
  const hasDates = Boolean(sp.checkIn && sp.checkOut);

  const suites = hasDates
    ? await findAvailableSuites({
        checkIn: new Date(sp.checkIn!),
        checkOut: new Date(sp.checkOut!),
        guests,
      })
    : await prisma.suite.findMany({ where: { active: true }, orderBy: { basePrice: "desc" } });

  const nights = hasDates
    ? Math.max(1, Math.round((new Date(sp.checkOut!).getTime() - new Date(sp.checkIn!).getTime()) / 86_400_000))
    : 0;

  const qs = (overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { checkIn: sp.checkIn, checkOut: sp.checkOut, guests: String(guests), ...overrides };
    Object.entries(merged).forEach(([k, v]) => v && params.set(k, v));
    return params.toString();
  };

  const fmtDay = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <div className="mx-auto max-w-7xl px-6 py-16 md:px-12 md:py-20">
      {/* Cabecera editorial + buscador */}
      <div className="border-b border-line pb-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="overline mb-3">{hasDates ? d.suitesOverlineAvail : d.suitesOverlineAll}</p>
            <h1 className="display text-5xl leading-none md:text-7xl">
              {hasDates ? d.suitesTitleAvail(suites.length) : d.suitesTitleAll}
            </h1>
            {hasDates && (
              <p className="mt-4 text-sm text-bone-dim">
                {fmtDay(sp.checkIn!)} → {fmtDay(sp.checkOut!)} · {nights} {d.night(nights)} · {guests} {d.guestWord(guests)}
              </p>
            )}
          </div>
          <div className="w-full lg:max-w-xl">
            <BookingSearch
              initialCheckIn={sp.checkIn ?? ""}
              initialCheckOut={sp.checkOut ?? ""}
              initialGuests={guests}
              lang={lang}
            />
          </div>
        </div>

        {/* Filtros activos */}
        {hasDates && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="border border-line px-3 py-1.5 text-[10px] uppercase tracking-widest text-bone-dim">
              {fmtDay(sp.checkIn!)} → {fmtDay(sp.checkOut!)}
            </span>
            <span className="border border-line px-3 py-1.5 text-[10px] uppercase tracking-widest text-bone-dim">
              {guests} {d.guestWord(guests)}
            </span>
            <Link
              href="/suites"
              className="text-[10px] uppercase tracking-widest text-gold transition-colors hover:text-gold-bright"
            >
              {lang === "en" ? "Clear filters ×" : "Limpiar filtros ×"}
            </Link>
          </div>
        )}
      </div>

      {/* Grid de suites */}
      <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {suites.map((suite) => {
          const s = suiteText(suite.slug, lang, {
            name: suite.name,
            tagline: suite.tagline,
            description: suite.description,
            amenities: suite.amenities as string[],
          });
          return (
          <Link key={suite.id} href={`/suites/${suite.slug}?${qs({})}`} className="group flex flex-col">
            <div className="relative aspect-[4/5] overflow-hidden bg-charcoal-2">
              <Image
                src={(suite.images as string[])[0]}
                alt={s.name}
                fill
                className="img-hover object-cover"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              />
              <span className="absolute left-4 top-4 bg-charcoal/85 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-gold backdrop-blur-sm">
                {suite.sizeSqm} m²
              </span>
              {hasDates && (
                <span className="absolute right-4 top-4 bg-gold px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-charcoal">
                  {lang === "en" ? "Available" : "Disponible"}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-line pt-4">
              <h2 className="display text-2xl leading-tight transition-colors group-hover:text-gold-bright">
                {s.name}
              </h2>
              <p className="shrink-0 text-sm text-gold">
                {formatCents(suite.basePrice, suite.currency, locale)}
                <span className="text-bone-dim">{d.perNight}</span>
              </p>
            </div>
            <p className="mt-1 text-sm text-bone-dim">{s.tagline}</p>
            <p className="mt-3 text-[10px] uppercase tracking-widest text-bone-dim">
              {d.sizeLine(suite.sizeSqm, suite.capacity)}
              {hasDates && (
                <>
                  {" · "}
                  {nights} {d.night(nights)} ={" "}
                  <span className="text-bone">{formatCents(suite.basePrice * nights, suite.currency, locale)}</span>
                </>
              )}
            </p>
            <span className="mt-4 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-gold opacity-0 transition-opacity group-hover:opacity-100">
              {lang === "en" ? "View suite" : "Ver suite"} <span aria-hidden>→</span>
            </span>
          </Link>
          );
        })}
      </div>

      {suites.length === 0 && (
        <div className="mt-16 border border-line p-10 text-center">
          <p className="display text-2xl">{lang === "en" ? "No availability for those dates" : "Sin disponibilidad para esas fechas"}</p>
          <p className="mt-3 text-sm text-bone-dim">{d.noResults}</p>
          <Link href="/suites" className="btn-gold mt-8 inline-block">
            {lang === "en" ? "View all suites" : "Ver todas las suites"}
          </Link>
        </div>
      )}

      {/* Calendario de disponibilidad */}
      <div className="mt-20 border-t border-line pt-12">
        <p className="overline mb-6">{lang === "en" ? "Availability by day" : "Disponibilidad por día"}</p>
        <AvailabilityCalendar lang={lang} />
      </div>
    </div>
  );
}
