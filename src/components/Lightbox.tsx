"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

/**
 * Lightbox — visor modal de imágenes para la galería de cada habitación.
 * Clic en una foto → se abre grande y centrada sobre fondo oscuro.
 * Flechas ‹ › para navegar, teclado (←/→), Escape o clic fuera para cerrar, botón X.
 */
export default function Lightbox({ images, alt }: { images: string[]; alt: string }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  const close = useCallback(() => setOpen(false), []);
  const prev = useCallback(() => setIndex((i) => (i - 1 + images.length) % images.length), [images.length]);
  const next = useCallback(() => setIndex((i) => (i + 1) % images.length), [images.length]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    }
    document.addEventListener("keydown", onKey);
    // Bloquea el scroll de fondo mientras el visor está abierto
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close, prev, next]);

  if (!images.length) return null;

  return (
    <>
      {/* Miniaturas de la galería */}
      <div className="grid gap-4 sm:grid-cols-2">
        {images.map((src, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setIndex(i);
              setOpen(true);
            }}
            aria-label={`${alt} — imagen ${i + 1}`}
            className="group relative block aspect-[4/3] cursor-zoom-in overflow-hidden"
          >
            <Image
              src={src}
              alt={`${alt} — ${i + 1}`}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              sizes="(max-width: 768px) 100vw, 40vw"
            />
            <span className="pointer-events-none absolute bottom-3 right-3 bg-charcoal/80 px-2 py-1 text-[10px] tracking-widest text-bone opacity-0 transition-opacity group-hover:opacity-100">
              {i + 1} / {images.length}
            </span>
          </button>
        ))}
      </div>

      {/* Visor modal */}
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/95"
          role="dialog"
          aria-modal="true"
          onClick={close}
        >
          {/* Botón cerrar */}
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar"
            className="absolute right-5 top-5 border border-line px-4 py-2 text-xs uppercase tracking-widest text-bone transition-colors hover:border-gold hover:text-gold"
          >
            ✕ Cerrar
          </button>

          {/* Flecha anterior */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              aria-label="Imagen anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 border border-line bg-charcoal/70 px-4 py-6 text-lg text-bone transition-colors hover:border-gold hover:text-gold md:left-8"
            >
              ‹
            </button>
          )}

          {/* Imagen grande */}
          <figure
            className="relative mx-14 h-[80vh] w-full max-w-5xl md:mx-20"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={images[index]}
              alt={`${alt} — ${index + 1}`}
              fill
              className="object-contain"
              sizes="100vw"
              priority
            />
            <figcaption className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] uppercase tracking-[0.25em] text-bone-dim">
              {alt} — {index + 1} / {images.length}
            </figcaption>
          </figure>

          {/* Flecha siguiente */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              aria-label="Imagen siguiente"
              className="absolute right-3 top-1/2 -translate-y-1/2 border border-line bg-charcoal/70 px-4 py-6 text-lg text-bone transition-colors hover:border-gold hover:text-gold md:right-8"
            >
              ›
            </button>
          )}
        </div>
      )}
    </>
  );
}
