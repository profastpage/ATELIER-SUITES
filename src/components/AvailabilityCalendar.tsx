"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { dateLocale, type Lang } from "@/lib/i18n";
interface Slot {
  date: string;
  available: number;
}

/**
 * Calendario interactivo: consulta /api/availability/calendar y muestra
 * en tiempo real cuántas suites quedan libres cada día.
 */
export default function AvailabilityCalendar({ lang = "es" }: { lang?: Lang }) {
  const locale = dateLocale(lang);
  const isEn = lang === "en";
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/availability/calendar")
      .then((r) => r.json())
      .then((d) => setSlots(d.slots ?? []))
      .catch(() => setSlots([]))
      .finally(() => setLoading(false));
  }, []);

  const days = slots.slice(0, 21); // próximos 3 semanas

  return (
    <div className="border border-line">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <p className="overline">{isEn ? "Calendar · next 3 weeks" : "Calendario · próximas 3 semanas"}</p>
        <Link href="/suites" className="text-xs uppercase tracking-widest text-gold hover:text-gold-bright">
          {isEn ? "Full availability →" : "Ver disponibilidad completa →"}
        </Link>
      </div>
      <div className="grid grid-cols-7 max-md:grid-cols-4">
        {loading &&
          Array.from({ length: 21 }).map((_, i) => <div key={i} className="border-b border-r border-line p-4" />)}
        {!loading &&
          days.map((slot) => {
            const d = new Date(slot.date);
            const isWeekend = d.getDay() === 5 || d.getDay() === 6;
            return (
              <div
                key={slot.date}
                className={`border-b border-r border-line p-4 transition-colors hover:bg-charcoal-2 ${
                  slot.available === 0 ? "opacity-30" : ""
                }`}
              >
                <p className="text-xs text-bone-dim">
                  {d.toLocaleDateString(locale, { weekday: "short" }).toUpperCase()}
                </p>
                <p className="display mt-1 text-2xl">{d.getDate()}</p>
                <p className={`mt-1 text-[10px] uppercase tracking-widest ${isWeekend ? "text-gold" : "text-bone-dim"}`}>
                  {slot.available === 0 ? (isEn ? "Full" : "Completo") : isEn ? `${slot.available} left` : `${slot.available} libres`}
                </p>
              </div>
            );
          })}
      </div>
    </div>
  );
}
