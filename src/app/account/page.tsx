import Link from "next/link";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata() {
  const lang = await getLang();
  return {
    title: lang === "en" ? "My bookings · Atelier Suites" : "Mis reservas · Atelier Suites",
  };
}

/**
 * "Mis reservas" — PWA: esta página queda cacheada por el Service Worker,
 * por lo que el huésped puede consultar sus reservas confirmadas sin conexión.
 */
export default async function AccountPage() {
  const lang = await getLang();
  const en = lang === "en";

  return (
    <div className="mx-auto max-w-3xl px-6 py-24 md:py-32">
      <p className="overline mb-4">{en ? "My bookings" : "Mis reservas"}</p>
      <h1 className="display text-5xl md:text-7xl">
        {en ? (
          <>
            Your bookings,
            <br />
            one tap away.
          </>
        ) : (
          <>
            Sus reservas,
            <br />a un toque.
          </>
        )}
      </h1>
      <p className="mt-6 max-w-md text-sm leading-loose text-bone-dim">
        {en
          ? "Every confirmation includes a unique reference. Use it to view and manage your booking — this page works even offline, thanks to the app's offline mode."
          : "Cada confirmación incluye una referencia única. Con ella puede consultar y gestionar su reserva — y esta página funciona incluso sin conexión, gracias al modo offline de la app."}
      </p>
      <div className="mt-12 space-y-4">
        <Link href="/booking/confirmation?ref=" className="block border border-line p-6 transition-colors hover:border-gold">
          <p className="text-sm">{en ? "Look up with my reference" : "Consultar con mi referencia"}</p>
          <p className="mt-1 text-xs text-bone-dim">
            {en ? "Enter the reference from your confirmation" : "Introduzca la referencia recibida en su confirmación"}
          </p>
        </Link>
        <Link href="/" className="block border border-line p-6 transition-colors hover:border-gold">
          <p className="text-sm">{en ? "New booking" : "Nueva reserva"}</p>
          <p className="mt-1 text-xs text-bone-dim">
            {en ? "Guaranteed direct rate, no commissions" : "Tarifa directa garantizada, sin comisiones"}
          </p>
        </Link>
      </div>
    </div>
  );
}
