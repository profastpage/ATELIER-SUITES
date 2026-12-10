import type { MetadataRoute } from "next";
import { cookies } from "next/headers";
import { brand } from "@/config/brand";

/** manifest.json generado desde la configuración de marca (PWA), bilingüe */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const lang = (await cookies()).get("lang")?.value === "en" ? "en" : "es";
  const en = lang === "en";

  return {
    name: brand.name,
    short_name: brand.nameShort,
    description: en
      ? `${brand.nameShort}. Book direct, no commissions.`
      : `${brand.nameShort}. Reserva directa sin comisiones.`,
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: brand.colors.bg,
    theme_color: brand.colors.bg,
    lang,
    categories: ["travel", "lifestyle"],
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: en
      ? [
          { name: "My bookings", url: "/account" },
          { name: "Book a suite", url: "/suites" },
        ]
      : [
          { name: "Mis reservas", url: "/account" },
          { name: "Reservar suite", url: "/suites" },
        ],
  };
}
