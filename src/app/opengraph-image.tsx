import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";

/**
 * Tarjeta Open Graph de marca (1200×630) para la home y páginas sin OG propio.
 * Estilo editorial oscuro con acentos dorados — misma identidad que el sitio.
 */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${brand.name} · Reserva directa, sin comisiones`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: brand.colors.bg,
          color: brand.colors.bone,
        }}
      >
        {/* Overline con filete dorado */}
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 64, height: 2, backgroundColor: brand.colors.gold }} />
          <p
            style={{
              margin: 0,
              fontSize: 26,
              letterSpacing: 14,
              textTransform: "uppercase",
              color: brand.colors.gold,
            }}
          >
            {brand.overline}
          </p>
        </div>

        {/* Nombre de marca */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <p
            style={{
              margin: 0,
              fontSize: 108,
              lineHeight: 1.05,
              letterSpacing: 6,
              color: brand.colors.bone,
            }}
          >
            {brand.name}
          </p>
          <p
            style={{
              margin: "28px 0 0",
              fontSize: 34,
              color: brand.colors.boneDim,
            }}
          >
            Reserva directa · Sin comisiones · Tarifa garantizada
          </p>
        </div>

        {/* Pie: dominio del despliegue */}
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 64, height: 2, backgroundColor: brand.colors.gold }} />
          <p
            style={{
              margin: 0,
              fontSize: 24,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: brand.colors.boneDim,
            }}
          >
            {(process.env.NEXT_PUBLIC_APP_URL ?? "https://atelier-suites.vercel.app")
              .replace(/^https?:\/\//, "")
              .replace(/\/$/, "")}
          </p>
        </div>
      </div>
    ),
    size,
  );
}
