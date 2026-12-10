import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import BookingSearch from "@/components/BookingSearch";
import { brand } from "@/config/brand";
import { formatCents } from "@/lib/utils";
import { getLang } from "@/lib/i18n-server";
import { dict, dateLocale } from "@/lib/i18n";
import { suiteText } from "@/config/suite-i18n";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const lang = await getLang();
  const d = dict[lang];
  // El hero usa la primera suite destacada; la sección "Suites" lista TODAS las activas.
  const [hero, allSuites, suiteCount] = await Promise.all([
    prisma.suite.findFirst({ where: { featured: true, active: true } }),
    prisma.suite.findMany({ where: { active: true }, orderBy: [{ featured: "desc" }, { basePrice: "asc" }] }),
    prisma.suite.count({ where: { active: true } }),
  ]);

  return (
    <div>
      {/* ── Hero a sangre (se desliza bajo el header transparente) ── */}
      <section className="relative -mt-[92px] flex h-[100svh] min-h-[620px] w-full items-end overflow-hidden">
        {hero && (
          <Image
            src={(hero.images as string[])[0]}
            alt={suiteText(hero.slug, lang, {
              name: hero.name,
              tagline: hero.tagline,
              description: hero.description,
              amenities: hero.amenities as string[],
            }).name}
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-tr from-black/80 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-charcoal via-charcoal/50 to-transparent" />
        <div className="relative z-10 w-full px-6 pb-20 pt-32 md:px-12 lg:px-24">
          <p className="overline mb-4">{d.heroOverline}</p>
          <h1 className="display max-w-4xl text-[clamp(2.75rem,7vw,6rem)] leading-[1.02]">
            {d.heroTitle1}
            <br />
            {d.heroTitle2}
          </h1>
          <p className="mt-6 max-w-md text-base leading-loose text-white/80 md:text-lg">
            {d.heroText(suiteCount)}
          </p>
          <div className="mt-10 flex items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-white/50">
            <span className="h-px w-10 bg-gold/60" /> {d.scroll}
          </div>
        </div>
      </section>

      {/* ── Buscador de disponibilidad ────────────── */}
      <section className="border-y border-line bg-charcoal-2">
        <div className="mx-auto max-w-7xl px-6 py-10 md:px-12">
          <BookingSearch lang={lang} />
        </div>
      </section>

      {/* ── Manifiesto editorial ──────────────────── */}
      <section className="mx-auto max-w-7xl px-6 py-28 md:px-12">
        <div className="grid gap-16 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="overline mb-6">{d.manifestoOverline}</p>
            <h2 className="display text-4xl leading-tight md:text-5xl">
              {d.manifestoTitle1}
              <br />
              {d.manifestoTitle2}
            </h2>
          </div>
          <div className="space-y-8 text-sm leading-loose text-bone-dim md:col-span-7 md:col-start-6 md:text-base">
            <p>{d.manifesto1}</p>
            <p>{d.manifesto2}</p>
            <div className="rule pt-8">
              <p className="overline">{d.directRate}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Suites ───────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-6 pb-28 md:px-12">
        <div className="mb-12 flex items-end justify-between">
          <h2 className="display text-4xl md:text-6xl">{d.suitesHeading}</h2>
          <Link href="/suites" className="text-xs uppercase tracking-[0.2em] text-gold hover:text-gold-bright">
            {d.viewAll}
          </Link>
        </div>
        <div className="grid gap-10 md:grid-cols-3">
          {allSuites.map((suite) => {
            const s = suiteText(suite.slug, lang, {
              name: suite.name,
              tagline: suite.tagline,
              description: suite.description,
              amenities: suite.amenities as string[],
            });
            return (
            <Link key={suite.id} href={`/suites/${suite.slug}`} className="group block">
              <div className="relative aspect-[4/5] overflow-hidden">
                <Image
                  src={(suite.images as string[])[0]}
                  alt={s.name}
                  fill
                  className="img-hover object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-line pt-4">
                <div>
                  <h3 className="display text-2xl transition-colors group-hover:text-gold-bright md:text-3xl">
                    {s.name}
                  </h3>
                  <p className="mt-1 text-sm text-bone-dim">{s.tagline}</p>
                </div>
                <p className="shrink-0 text-sm text-gold">
                  {d.from} {formatCents(suite.basePrice, suite.currency, dateLocale(lang))}
                  <span className="text-bone-dim">{d.perNight}</span>
                </p>
              </div>
            </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
