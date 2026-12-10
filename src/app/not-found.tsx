import Link from "next/link";
import { getLang } from "@/lib/i18n-server";

export default async function NotFound() {
  const lang = await getLang();
  const en = lang === "en";
  return (
    <div className="mx-auto max-w-3xl px-6 py-32 text-center">
      <p className="overline mb-4">404</p>
      <h1 className="display text-5xl">{en ? "Page not found" : "Página no encontrada"}</h1>
      <p className="mt-4 text-bone-dim">
        {en
          ? "The page you are looking for does not exist or has moved."
          : "La página que busca no existe o ha cambiado de lugar."}
      </p>
      <Link href="/" className="btn-ghost mt-10 inline-block">
        {en ? "Back home" : "Volver al inicio"}
      </Link>
    </div>
  );
}
