"use client";

import { useCallback, useEffect, useState } from "react";

function withTimeout<T>(p: Promise<T>, ms: number, msg: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(msg)), ms)),
  ]);
}

export default function PushSubscribe({ guestEmail, lang = "es" }: { guestEmail?: string; lang?: "es" | "en" }) {
  const en = lang === "en";
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (!("serviceWorker" in navigator)) throw new Error(en ? "Service Worker not supported" : "Service Worker no soportado");
    if (!("PushManager" in window)) throw new Error(en ? "Push not supported in this browser" : "Push no soportado en este navegador");

    // Registramos explícitamente (idempotente) para obtener el error real si falla
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    if (reg.installing || reg.waiting) {
      await withTimeout(
        new Promise<void>((resolve) => {
          const worker = reg.installing ?? reg.waiting;
          if (!worker) return resolve();
          worker.addEventListener("statechange", () => {
            if (worker.state === "activated") resolve();
          });
        }),
        15_000,
        en ? "The Service Worker did not activate (check /sw.js)" : "El Service Worker no se activó (revisa /sw.js)",
      );
    }
    await withTimeout(navigator.serviceWorker.ready, 12_000, en ? "The Service Worker did not activate (check /sw.js)" : "El Service Worker no se activó (revisa /sw.js)");

    // Si ya existe suscripción, la reenviamos al backend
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
  }, [save, en]);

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

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "RESUBSCRIBE") {
        subscribe().catch((err) => setError(String(err)));
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [subscribe]);

  async function enablePush() {
    setBusy(true);
    setError(null);
    try {
      let result = Notification.permission;
      if (result === "default") result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") throw new Error(en ? "Notification permission not granted" : "Permiso de notificaciones no concedido");
      await subscribe();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (permission === "unsupported") return null;

  if (subscribed) {
    return <p className="text-xs uppercase tracking-widest text-bone-dim">{en ? "Notifications enabled" : "Notificaciones activadas"}</p>;
  }

  return (
    <div>
      <button onClick={enablePush} disabled={busy} className="btn-ghost">
        {busy ? (en ? "One moment…" : "Un momento…") : en ? "Get alerts (check-in, suite ready, offers)" : "Recibir avisos (check-in, suite lista, ofertas)"}
      </button>
      {error && (
        <p className="mt-3 border border-gold/40 bg-gold/10 p-3 text-xs text-gold">
          {error}
        </p>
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
