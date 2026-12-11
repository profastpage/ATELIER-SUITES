import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import SuiteBookingPanel from "@/components/SuiteBookingPanel";
import Lightbox from "@/components/Lightbox";
import { getLang } from "@/lib/i18n-server";
import { dict } from "@/lib/i18n";
import { brand } from "@/config/brand";
import { suiteText, extraText } from "@/config/suite-i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lang = await getLang();
  const suite = await prisma.suite.findUnique({ where: { slug } });
  if (!suite || !suite.active) return {};

  const s = suiteText(suite.slug, lang, {
    name: suite.name,
    tagline: suite.tagline,
    description: suite.description,
    amenities: suite.amenities as string[],
  });
  const en = lang === "en";
  const price = `S/ ${(suite.basePrice / 100).toLocaleString("es-PE")}`;

  return {
    title: `${s.name} · ${brand.nameShort}`,
    description: en
      ? `${s.tagline} — ${price} per night. Book directly with ${brand.nameShort}: no commissions, best rate guaranteed.`
      : `${s.tagline} — ${price} por noche. Reserve directamente con ${brand.nameShort}: sin comisiones y con la mejor tarifa garantizada.`,
  };
}

export default async function SuiteDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const lang = await getLang();
  const d = dict[lang];

  const suite = await prisma.suite.findUnique({ where: { slug } });
  if (!suite || !suite.active) notFound();

  const s = suiteText(suite.slug, lang, {
    name: suite.name,
    tagline: suite.tagline,
    description: suite.description,
    amenities: suite.amenities as string[],
  });

  const extras = await prisma.extra.findMany({ where: { active: true }, orderBy: { unitPrice: "asc" } });

  return (
    <div>
      {/* Imagen a sangre: se desliza bajo el header transparente (igual que la home) */}
      <section className="relative -mt-[92px] h-[70vh] w-full">
        <Image src={(suite.images as string[])[0]} alt={s.name} fill priority className="object-cover" sizes="100vw" />
        {/* Velo superior para que el header transparente siempre se lea */}
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-charcoal/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal to-transparent" />
        <div className="absolute bottom-0 left-0 px-6 pb-10 md:px-12 lg:px-24">
          <p className="overline mb-3">{d.suiteOverline}</p>
          <h1 className="display text-5xl md:text-8xl">{s.name}</h1>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-16 px-6 py-20 md:px-12 lg:grid-cols-12">
        {/* Columna editorial */}
        <div className="lg:col-span-7">
          <p className="display text-2xl text-gold md:text-3xl">{s.tagline}</p>
          <p className="mt-8 text-base leading-loose text-bone-dim">{s.description}</p>

          <div className="rule mt-12 pt-8">
            <p className="overline mb-6">{d.amenities}</p>
            <ul className="grid grid-cols-2 gap-3 text-sm text-bone-dim md:grid-cols-3">
              {s.amenities.map((a) => (
                <li key={a} className="border border-line px-4 py-3">
                  {a}
                </li>
              ))}
            </ul>
          </div>

          {/* Galería con visor Lightbox: clic para ver en grande */}
          {(suite.images as string[]).length > 2 && (
            <div className="rule mt-16 pt-8">
              <p className="overline mb-6">{lang === "en" ? "The room, in detail" : "La habitación, al detalle"}</p>
              <Lightbox images={(suite.images as string[]).slice(1)} alt={s.name} />
            </div>
          )}
        </div>

        {/* Panel de reserva (sticky) */}
        <aside className="lg:col-span-5">
          <div className="sticky top-8 border border-line bg-charcoal-2 p-5 sm:p-8">
            <SuiteBookingPanel
              suite={{
                id: suite.id,
                name: s.name,
                capacity: suite.capacity,
                basePrice: suite.basePrice,
                currency: suite.currency,
              }}
              extras={extras.map((e) => {
                const t = extraText(e.slug, lang, { name: e.name, description: e.description });
                return {
                  id: e.id,
                  name: t.name,
                  description: t.description,
                  unitPrice: e.unitPrice,
                  category: e.category,
                };
              })}
              initial={{ checkIn: sp.checkIn, checkOut: sp.checkOut, guests: Number(sp.guests ?? 2) }}
              lang={lang}
            />
            <p className="mt-6 text-center text-xs text-bone-dim">{d.detailNote}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
