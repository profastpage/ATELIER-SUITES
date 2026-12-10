"use client";

import { useCallback, useEffect, useState } from "react";

function withTimeout<T>(p: Promise<T>, ms: number, msg: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(msg)), ms)),
  ]);
}

/**
 * Suscripción a notificaciones push del hotel, con ciclo completo:
 * activar → (ventana de permiso SIEMPRE visible) → permitir → activadas
 * → desactivar → volver a activar. Pensada para demostración a dueños de negocio.
 */
export default function PushSubscribe({ guestEmail, lang = "es" }: { guestEmail?: string; lang?: "es" | "en" }) {
  const en = lang === "en";
  const t = {
    ask: en ? "Get alerts (check-in, suite ready, offers)" : "Recibir avisos (check-in, suite lista, ofertas)",
    on: en ? "Notifications active" : "Notificaciones activas",
    off: en ? "Turn off" : "Desactivar",
    title: en ? "The hotel would like to send you notifications" : "El hotel desea enviarle notificaciones",
    body: en
      ? "Turn on notifications and get a 10% discount on your next visit. Plus: «Your check-in is ready», «Your suite is prepared», early offers. No spam."
      : "Active las notificaciones y obtenga un 10% de descuento en su próxima visita. Además: «Su check-in está listo», «Su suite está preparada», ofertas anticipadas. Nada de correo basura.",
    allow: en ? "Allow" : "Permitir",
    noThanks: en ? "No, thanks" : "No, gracias",
    denied: en
      ? "Notifications are blocked in this browser. Re-enable them from the padlock icon in the address bar (Notifications → Allow), then press the button again."
      : "Las notificaciones están bloqueadas en este navegador. Actívelas desde el candado de la barra de direcciones (Notificaciones → Permitir) y vuelva a pulsar el botón.",
    unsupported: en ? "Notifications not supported in this browser" : "Notificaciones no soportadas en este navegador",
  };

  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [askOpen, setAskOpen] = useState(false);

  const save = useCallback(
    async (sub: PushSubscription) => {
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...sub.toJSON(), guestEmail }),
      });
      if (!res.ok) throw new Error(en ? `Could not save subscription (HTTP ${res.status})` : `No se pudo guardar la suscripción (HTTP ${res.status})`);
      setSubscribed(true);
    },
    [guestEmail, en],
  );

  const subscribe = useCallback(async () => {
    if (!("serviceWorker" in navigator)) throw new Error(t.unsupported);
    if (!("PushManager" in window)) throw new Error(t.unsupported);

    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    // El SW usa skipWaiting (se auto-activa al actualizarse); basta esperar
    // a que exista un registro activo para este origen.
    let active = reg.active;
    if (!active) {
      active = await withTimeout(
        navigator.serviceWorker.ready.then((r) => r.active),
        15_000,
        en ? "The Service Worker did not activate (check /sw.js)" : "El Service Worker no se activó (revisa /sw.js)",
      );
    }
    if (!active) throw new Error(en ? "The Service Worker did not activate (check /sw.js)" : "El Service Worker no se activó (revisa /sw.js)");

    const existing = await reg.pushManager.getSubscription();
    if (existing) {
      await save(existing);
      return;
    }

    let vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    try {
      const res = await fetch("/api/push/subscribe");
      const data = await res.json();
      if (data.publicKey) vapid = data.publicKey;
    } catch {
      /* fallback */
    }
    if (!vapid) throw new Error(en ? "Missing VAPID public key" : "Falta la clave pública VAPID");

    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapid),
    });
    await save(sub);
  }, [save, en, t.unsupported]);

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission);
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setSubscribed(Boolean(sub)))
      .catch(() => {});
  }, []);

  /** Ventana propia SIEMPRE visible antes del permiso nativo del navegador. */
  function requestFlow() {
    setError(null);
    setAskOpen(true);
  }

  async function allow() {
    setAskOpen(false);
    setBusy(true);
    try {
      let result = Notification.permission;
      if (result === "default") {
        // El navegador muestra SU ventana; con timeout para no quedar colgado
        result = await withTimeout(
          Notification.requestPermission(),
          60_000,
          en ? "Permission prompt timed out" : "La ventana de permiso expiró; inténtelo de nuevo",
        );
      }
      setPermission(result);
      if (result !== "granted") {
        setError(result === "denied" ? t.denied : t.unsupported);
        return;
      }
      await subscribe();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = reg && (await reg.pushManager.getSubscription());
      if (sub) {
        await sub.unsubscribe();
        await fetch(`/api/push/subscribe?endpoint=${encodeURIComponent(sub.endpoint)}`, { method: "DELETE" }).catch(() => {});
      }
      setSubscribed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (permission === "unsupported") return null;

  return (
    <div>
      {subscribed ? (
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping bg-green-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 bg-green-500" />
            </span>
            <p className="text-xs uppercase tracking-widest text-green-400">{t.on}</p>
            <button onClick={disable} disabled={busy} className="text-[10px] uppercase tracking-widest text-bone-dim underline underline-offset-4 hover:text-gold">
              {busy ? "…" : t.off}
            </button>
          </div>
          <p className="mt-2 pl-5 text-[10px] leading-relaxed text-bone-dim">
            {en
              ? "This device is connected to the hotel's alert channel. Send a test alert from the admin panel to see it live."
              : "Este dispositivo está conectado al canal de avisos del hotel. Envíe una prueba desde el panel del hotel para verlo en vivo."}
          </p>
        </div>
      ) : (
        <button onClick={requestFlow} disabled={busy} className="btn-ghost">
          {busy ? (en ? "One moment…" : "Un momento…") : t.ask}
        </button>
      )}
      {error && <p className="mt-3 border border-gold/40 bg-gold/10 p-3 text-xs text-gold">{error}</p>}

      {askOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/90 px-6" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm border border-gold bg-charcoal-2 p-8">
            <p className="overline mb-4">{en ? "Hotel notifications" : "Notificaciones del hotel"}</p>
            <p className="display text-xl leading-snug">{t.title}</p>
            <p className="mt-3 text-xs leading-loose text-bone-dim">{t.body}</p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              <button onClick={() => setAskOpen(false)} className="btn-ghost text-xs">
                {t.noThanks}
              </button>
              <button onClick={allow} disabled={busy} className="btn-gold text-xs disabled:opacity-40">
                {busy ? "…" : t.allow}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}
