"use client";

/**
 * BOTÓN "INSTALAR LA APP" (PWA con un clic).
 *
 * - Chrome/Edge/Android: captura beforeinstallprompt y lanza el instalador
 *   nativo del navegador al hacer clic (un clic, icono propio del hotel).
 * - iPhone (Safari): muestra la ruta manual (Compartir → Añadir a pantalla).
 * - No se muestra si la app ya está instalada (display-mode: standalone)
 *   ni tras instalarse (evento appinstalled).
 */
import { useEffect, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";
import { brand } from "@/config/brand";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallApp({ lang = "es" }: { lang?: Lang }) {
  const d = dict[lang];
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSHelp, setShowIOSHelp] = useState(false);
  const [hidden, setHidden] = useState(true); // visible solo si hay algo que ofrecer

  useEffect(() => {
    // ¿Ya está instalada? No mostrar nada.
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
    setIsIOS(ios);

    // Evento temprano capturado por el script del layout
    const early = (window as Window & { __installEvent?: BeforeInstallPromptEvent }).__installEvent;
    if (early) {
      setPromptEvent(early);
      setHidden(false);
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    const onAvailable = () => {
      const ev = (window as Window & { __installEvent?: BeforeInstallPromptEvent }).__installEvent;
      if (ev) {
        setPromptEvent(ev);
        setHidden(false);
      }
    };
    const onInstalled = () => setHidden(true);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("installpromptavailable", onAvailable);
    window.addEventListener("appinstalled", onInstalled);
    // En iOS no hay beforeinstallprompt: se muestra la guía manual
    if (ios) setHidden(false);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("installpromptavailable", onAvailable);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setHidden(true);
    setPromptEvent(null);
  }

  if (hidden) return null;

  return (
    <div className="border border-line p-6">
      <p className="overline mb-2">{d.iTitle}</p>
      <p className="mb-4 text-sm text-bone-dim">{d.iBody(brand.nameShort)}</p>

      {promptEvent ? (
        <button type="button" onClick={install} className="btn-gold">
          {d.iButton}
        </button>
      ) : isIOS ? (
        <>
          <button
            type="button"
            onClick={() => setShowIOSHelp((v) => !v)}
            className="btn-ghost"
          >
            {d.iButton}
          </button>
          {showIOSHelp && (
            <ol className="mt-3 space-y-1 text-xs text-bone-dim">
              <li>1. {lang === "en" ? "Tap the Share button in Safari" : "Toca el botón Compartir en Safari (⬆️)"}</li>
              <li>2. {lang === "en" ? "Choose “Add to Home Screen”" : "Elige «Añadir a pantalla de inicio»"}</li>
              <li>3. {lang === "en" ? "Confirm with “Add”" : "Confirma con «Añadir»"}</li>
            </ol>
          )}
        </>
      ) : null}
    </div>
  );
}
