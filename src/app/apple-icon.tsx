import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Icono para iOS (apple-touch-icon), generado como PNG en tiempo de build. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0c0f14",
          color: "#b39159",
          fontSize: 104,
          fontFamily: "Georgia, serif",
          letterSpacing: 2,
        }}
      >
        A
      </div>
    ),
    { ...size },
  );
}
