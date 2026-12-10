"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";
import { localDay } from "@/lib/utils";

const FIELD =
  "w-full border-b border-white/20 bg-transparent px-0 py-3 text-sm text-bone outline-none transition-colors duration-300 focus:border-gold [color-scheme:dark]";

/** Buscador de disponibilidad: fechas + huéspedes → /suites. Clic en cualquier zona abre el calendario. */
export default function BookingSearch({
  initialCheckIn = "",
  initialCheckOut = "",
  initialGuests = 2,
  lang = "es",
}: {
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
  lang?: Lang;
}) {
  const d = dict[lang];
  const router = useRouter();
  const today = localDay();
  const inRef = useRef<HTMLInputElement>(null);
  const outRef = useRef<HTMLInputElement>(null);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(initialGuests);

  function updateCheckIn(value: string) {
    setCheckIn(value);
    if (!value) return;
    if (!checkOut || checkOut <= value) {
      const d = new Date(`${value}T12:00:00`);
      d.setDate(d.getDate() + 2);
      setCheckOut(localDay(d));
    }
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({ guests: String(guests) });
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    router.push("/suites?" + params.toString());
  }

  function openPicker(ref: React.RefObject<HTMLInputElement | null>) {
    const el = ref.current;
    if (!el) return;
    el.focus();
    try {
      el.showPicker?.();
    } catch {
      /* fallback: input enfocado */
    }
  }

  // Clic en zona vacía del buscador → abre directamente la entrada
  function onFormClick(e: React.MouseEvent<HTMLFormElement>) {
    const target = e.target as HTMLElement;
    if (target.closest("input, select, button, option, a")) return;
    openPicker(inRef);
  }

  return (
    <form
      onSubmit={search}
      onClick={onFormClick}
      className="grid cursor-pointer gap-6 md:grid-cols-[1fr_1fr_auto_auto] md:items-end md:gap-8"
    >
      <label className="group block" onClick={() => openPicker(inRef)}>
        <span className="overline mb-2 block">{d.searchCheckIn}</span>
        <input
          ref={inRef}
          type="date"
          required
          min={today}
          value={checkIn}
          onClick={(e) => e.currentTarget.showPicker?.()}
          onChange={(e) => updateCheckIn(e.target.value)}
          className={FIELD}
        />
      </label>

      <label className="group block" onClick={() => openPicker(outRef)}>
        <span className="overline mb-2 block">{d.searchCheckOut}</span>
        <input
          ref={outRef}
          type="date"
          required
          min={checkIn || today}
          value={checkOut}
          onClick={(e) => e.currentTarget.showPicker?.()}
          onChange={(e) => setCheckOut(e.target.value)}
          className={FIELD}
        />
      </label>

      <label className="block" onClick={(e) => e.stopPropagation()}>
        <span className="overline mb-2 block">{d.searchGuests}</span>
        <select
          value={guests}
          onChange={(e) => setGuests(Number(e.target.value))}
          className={FIELD + " cursor-pointer"}
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n} value={n} className="bg-charcoal">
              {n} {d.guest(n)}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        className="inline-block border border-gold bg-gold px-10 py-3 text-xs uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:bg-transparent hover:text-gold"
      >
        {d.check}
      </button>
    </form>
  );
}
