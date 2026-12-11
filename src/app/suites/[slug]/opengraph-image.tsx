import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";

/**
 * Open Graph dinámico por suite: foto real a sangre con velo oscuro,
 * nombre de la suite y tarifa por noche. Compartir una suite en WhatsApp
 * muestra SU imagen, no la genérica de marca.
 *
 * Tamaño 600×315 (proporción 1.91:1 estándar) y PNG: @vercel/og de esta
 * versión solo rasteriza PNG, y a 1200×630 una foto supera 900KB — WhatsApp
 * deja de mostrar vistas previas con imágenes tan pesadas. A 600×315 pesa ~10× menos.
 */
export const size = { width: 600, height: 315 };
export const contentType = "image/png";
export const alt = "Suite · Atelier Suites";

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const suite = await prisma.suite.findUnique({ where: { slug } });

  const name = suite?.name ?? "Atelier Suites";
  const price =
    suite != null
      ? `S/ ${(suite.basePrice / 100).toLocaleString("es-PE")} / noche`
      : "Reserva directa · Sin comisiones";

  // Foto a sangre: se baja a data-URI con tolerancia a fallos (sin foto → velo editorial).
  // Se pide a 640px/q70: detrás del velo no se aprecia más resolución.
  let photo: string | null = null;
  const raw = (suite?.images as string[] | undefined)?.[0];
  const src =
    raw && raw.includes("images.unsplash.com")
      ? raw.replace(/w=\d+/, "w=640").replace(/q=\d+/, "q=70")
      : raw;
  if (src) {
    try {
      const res = await fetch(src, { signal: AbortSignal.timeout(8_000) });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        photo = `data:${res.headers.get("content-type") ?? "image/jpeg"};base64,${buf.toString("base64")}`;
      }
    } catch {
      photo = null;
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: "32px 36px",
          backgroundColor: "#0c0f14",
          backgroundImage: photo
            ? `url(${photo})`
            : "linear-gradient(135deg, #0c0f14 0%, #1a2030 100%)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "#e8e3d9",
        }}
      >
        {/* Velo inferior para legibilidad */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            top: 0,
            display: "flex",
            backgroundColor: "rgba(12, 15, 20, 0.45)",
          }}
        />

        {/* Contenido */}
        <div
          style={{
            position: "absolute",
            left: 36,
            right: 36,
            bottom: 40,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 28, height: 2, backgroundColor: "#b39159" }} />
            <p
              style={{
                margin: 0,
                fontSize: 12,
                letterSpacing: 6,
                textTransform: "uppercase",
                color: "#b39159",
              }}
            >
              Suite
            </p>
          </div>
          <p style={{ margin: "9px 0 0", fontSize: 46, lineHeight: 1.05, display: "flex" }}>
            {name}
          </p>
          <p style={{ margin: "10px 0 0", fontSize: 16, color: "#d4b478", display: "flex" }}>
            {price}
          </p>
        </div>
      </div>
    ),
    size,
  );
}
