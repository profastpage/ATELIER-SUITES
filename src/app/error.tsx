"use client";

import { useEffect } from "react";

/** Frontera de error global (evita la pantalla en blanco si falla un componente). */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const en =
    typeof document !== "undefined" && document.documentElement.lang === "en";

  return (
    <div className="mx-auto max-w-3xl px-6 py-32 text-center">
      <p className="overline mb-4">{en ? "Unexpected error" : "Error inesperado"}</p>
      <h1 className="display text-5xl">
        {en ? "Something went wrong." : "Algo no ha ido bien."}
      </h1>
      <p className="mt-4 text-bone-dim">
        {en
          ? "Please try again. If the problem persists, contact the hotel by WhatsApp."
          : "Inténtelo de nuevo. Si el problema continúa, contacte con el hotel por WhatsApp."}
      </p>
      <button onClick={reset} className="btn-gold mt-10 inline-block">
        {en ? "Try again" : "Reintentar"}
      </button>
    </div>
  );
}
