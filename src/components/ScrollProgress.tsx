"use client";

import { useEffect, useRef } from "react";

/**
 * Barra de progreso de lectura superior.
 * Finísima línea dorada con brillo que avanza según el scroll.
 * Usa transform: scaleX para no forzar repintados.
 */
export default function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    let raf = 0;

    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;
      el.style.transform = `scaleX(${progress})`;
      raf = 0;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] bg-white/[0.04]"
    >
      <div
        ref={bar}
        className="h-full origin-left bg-gradient-to-r from-gold via-gold-bright to-gold"
        style={{
          transform: "scaleX(0)",
          boxShadow: "0 0 14px rgba(212, 180, 120, 0.65), 0 0 30px rgba(179, 145, 89, 0.35)",
          willChange: "transform",
        }}
      />
    </div>
  );
}
