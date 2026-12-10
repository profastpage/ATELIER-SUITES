"use client";

import { useEffect } from "react";

/**
 * Registra el Service Worker solo en producción.
 *
 * IMPORTANTE: en desarrollo Turbopack sirve los chunks con rutas estables
 * (`/_next/static/chunks/...`) cuyo contenido cambia en cada compilación.
 * El SW los guardaba con "cache-first", así que al recargar (por ejemplo al
 * cambiar de idioma) el navegador servía JS/CSS viejos → la página se rompía.
 * En dev desregistramos cualquier SW y limpiamos sus cachés.
 */
export default function PWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
      if ("caches" in window) {
        caches
          .keys()
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .catch(() => {});
      }
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.error("[PWA] Error registrando el Service Worker:", err);
    });
  }, []);
  return null;
}
