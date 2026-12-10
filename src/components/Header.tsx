"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { dict, LANGS, type Lang } from "@/lib/i18n";

export default function Header({ lang }: { lang: Lang }) {
  const d = dict[lang];
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  const NAV = [
    { href: "/suites", label: d.navSuites },
    { href: "/account", label: d.navBookings },
    { href: "/admin", label: d.navPanel },
  ];

  function switchLang(next: Lang) {
    document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Estilo eBay: baja → se oculta; sube → reaparece
      if (Math.abs(y - lastY) > 6) {
        if (y > 140 && y > lastY) setHidden(true);
        else setHidden(false);
      }
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Bloquea el scroll del body con el menú abierto
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-[transform,background-color,border-color] duration-300 ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        } ${
          scrolled
            ? "border-line bg-[#0a0a0a]/80 backdrop-blur-md"
            : "border-white/10 bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 md:px-12">
          <Link href="/" className="group" onClick={() => setOpen(false)}>
            <p className="overline mb-1">{brand.overline}</p>
            <p className="display text-2xl leading-none transition-colors group-hover:text-gold-bright md:text-3xl">
              {brand.name}
            </p>
          </Link>

          {/* Nav desktop */}
          <nav className="hidden items-center gap-10 text-xs uppercase tracking-[0.2em] text-bone-dim md:flex">
            {NAV.slice(0, 2).map((item) => (
              <Link key={item.href} href={item.href} className="transition-colors hover:text-gold">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-5">
            {/* Selector de idioma */}
            <div className="hidden items-center gap-2 text-[11px] uppercase tracking-[0.2em] md:flex">
              {LANGS.map((l, i) => (
                <span key={l} className="flex items-center gap-2">
                  {i > 0 && <span className="text-line">/</span>}
                  <button
                    onClick={() => l !== lang && switchLang(l)}
                    aria-label={l === "es" ? "Español" : "English"}
                    className={`transition-colors ${
                      l === lang ? "text-gold" : "text-bone-dim hover:text-bone"
                    }`}
                  >
                    {l.toUpperCase()}
                  </button>
                </span>
              ))}
            </div>

            <Link
              href="/suites"
              className="hidden border border-gold/70 bg-transparent px-6 py-3 text-xs uppercase tracking-[0.2em] text-gold transition-colors duration-300 hover:bg-gold hover:text-charcoal md:inline-block"
            >
              {d.navBook}
            </Link>

            {/* Hamburguesa minimalista: 2 líneas finas (solo móvil) */}
            <button
              aria-label="Menú"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="group flex h-10 w-10 flex-col items-center justify-center gap-[7px] md:hidden"
            >
              <span
                className={`block h-px w-7 bg-bone transition-all duration-300 ${
                  open ? "translate-y-[4px] rotate-45" : "group-hover:bg-gold"
                }`}
              />
              <span
                className={`block h-px w-7 bg-bone transition-all duration-300 ${
                  open ? "-translate-y-[4px] -rotate-45" : "group-hover:bg-gold"
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Menú móvil a pantalla completa */}
      <div
        className={`fixed inset-0 z-40 flex flex-col items-center justify-center bg-charcoal/95 backdrop-blur-md transition-opacity duration-300 md:hidden ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <nav className="flex flex-col items-center gap-10">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="display text-4xl text-bone transition-colors hover:text-gold"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/suites" onClick={() => setOpen(false)} className="btn-gold mt-14">
          {d.navBook}
        </Link>
        <div className="mt-10 flex items-center gap-3 text-sm uppercase tracking-[0.2em]">
          {LANGS.map((l, i) => (
            <span key={l} className="flex items-center gap-3">
              {i > 0 && <span className="text-line">/</span>}
              <button
                onClick={() => l !== lang && switchLang(l)}
                className={l === lang ? "text-gold" : "text-bone-dim"}
              >
                {l.toUpperCase()}
              </button>
            </span>
          ))}
        </div>
        <p className="overline absolute bottom-12">{brand.nameShort}</p>
      </div>
    </>
  );
}
