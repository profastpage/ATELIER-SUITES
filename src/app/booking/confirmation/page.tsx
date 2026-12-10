import { Suspense } from "react";
import ConfirmationClient from "./ConfirmationClient";
import { getLang } from "@/lib/i18n-server";

export default async function ConfirmationPage() {
  const lang = await getLang();
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-6 py-32">
          <p className="overline">{lang === "en" ? "Loading…" : "Cargando…"}</p>
        </div>
      }
    >
      <ConfirmationClient lang={lang} />
    </Suspense>
  );
}
