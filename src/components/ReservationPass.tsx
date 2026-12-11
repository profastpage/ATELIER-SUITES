"use client";

/**
 * PASAPORTE DE RESERVA — QR + ficha imprimible (PDF vía Ctrl+P / Guardar como PDF).
 *
 * El QR NO codifica el texto de la reserva: apunta a la URL pública de la reserva
 * (`/booking/confirmation?ref=XXX`). Al escanearlo en recepción se abre la reserva
 * REAL validada contra la base de datos (nombre, fechas, estado, extras).
 * Si la reserva fue cancelada, el QR lo refleja al instante.
 */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { dict, type Lang } from "@/lib/i18n";
import { brand } from "@/config/brand";
import { formatCents, formatDate } from "@/lib/utils";

interface PassData {
  reference: string;
  status: string;
  suiteName: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  total: number;
  discount?: number;
  finalTotal?: number;
  promoCode?: string | null;
  currency: string;
  extras: { name: string; quantity: number; unitPrice: number }[];
}

export default function ReservationPass({
  res,
  lang = "es",
  loyalty,
}: {
  res: PassData;
  lang?: Lang;
  loyalty?: { code: string; percent: number } | null;
}) {
  const d = dict[lang];
  const locale = lang === "en" ? "en-US" : "es-PE";
  const [qr, setQr] = useState<string>("");

  useEffect(() => {
    const url = `${window.location.origin}/booking/confirmation?ref=${res.reference.toUpperCase()}`;
    QRCode.toDataURL(url, {
      margin: 1,
      width: 360,
      color: { dark: "#0c0f14", light: "#ffffff" },
      errorCorrectionLevel: "M",
    })
      .then(setQr)
      .catch(() => setQr(""));
  }, [res.reference]);

  const statusLabel =
    res.status === "CONFIRMED"
      ? lang === "en" ? "CONFIRMED" : "CONFIRMADA"
      : res.status === "PENDING"
        ? lang === "en" ? "PENDING" : "PENDIENTE"
        : res.status === "CANCELLED"
          ? lang === "en" ? "CANCELLED" : "CANCELADA"
          : lang === "en" ? "COMPLETED" : "COMPLETADA";

  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={() => window.print()}
        className="btn-ghost"
        disabled={!qr}
      >
        {d.cPassButton}
      </button>
      <p className="mt-2 text-[11px] text-bone-dim">{d.cPassHint}</p>

      {/* Ficha imprimible: solo visible al imprimir (ver @media print en globals.css) */}
      <div id="reservation-pass" className="hidden">
        <div style={{ fontFamily: "Georgia, serif", color: "#0c0f14" }}>
          <p style={{ letterSpacing: "0.35em", fontSize: 10, color: "#8a6f42", margin: "0 0 6px" }}>
            {brand.name.toUpperCase()}
          </p>
          <h1 style={{ fontSize: 26, fontWeight: 400, margin: "0 0 4px" }}>
            {lang === "en" ? "Reservation pass" : "Pasaporte de reserva"}
          </h1>
          <p style={{ fontSize: 11, color: "#666", margin: "0 0 18px" }}>
            {lang === "en"
              ? "Present this code at reception. The QR opens your live booking."
              : "Presente este código en recepción. El QR abre su reserva en vivo."}
          </p>

          <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
            {qr && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={qr} alt="QR" width={150} height={150} style={{ border: "1px solid #0c0f14" }} />
            )}
            <div style={{ flex: 1, fontSize: 12, lineHeight: 1.9 }}>
              <p style={{ margin: 0 }}>
                <span style={{ color: "#666" }}>{lang === "en" ? "Reference" : "Referencia"}:</span>{" "}
                <strong style={{ letterSpacing: "0.15em" }}>{res.reference.toUpperCase()}</strong>{" "}
                <span style={{ border: "1px solid #8a6f42", color: "#8a6f42", padding: "1px 8px", fontSize: 10, letterSpacing: "0.15em" }}>
                  {statusLabel}
                </span>
              </p>
              <p style={{ margin: 0 }}><span style={{ color: "#666" }}>{lang === "en" ? "Guest" : "Huésped"}:</span> {res.guestName}</p>
              <p style={{ margin: 0 }}><span style={{ color: "#666" }}>{lang === "en" ? "Suite" : "Suite"}:</span> {res.suiteName}</p>
              <p style={{ margin: 0 }}>
                <span style={{ color: "#666" }}>{lang === "en" ? "Dates" : "Fechas"}:</span>{" "}
                {formatDate(res.checkIn, locale)} → {formatDate(res.checkOut, locale)} · {d.cNightsGuests(res.nights, res.guests)}
              </p>
              {res.extras.length > 0 && (
                <p style={{ margin: 0 }}>
                  <span style={{ color: "#666" }}>{d.cExtras}:</span>{" "}
                  {res.extras.map((e) => `${e.name} × ${e.quantity}`).join(", ")}
                </p>
              )}
              <p style={{ margin: 0 }}>
                <span style={{ color: "#666" }}>{d.cTotal}:</span>{" "}
                {typeof res.discount === "number" && res.discount > 0 ? (
                  <>
                    <span style={{ color: "#8fd694" }}>− {formatCents(res.discount, res.currency, locale)}</span>{" "}
                    <span style={{ textDecoration: "line-through", color: "#999" }}>{formatCents(res.total, res.currency, locale)}</span>{" "}
                    <strong>{formatCents(res.finalTotal ?? res.total, res.currency, locale)}</strong>
                  </>
                ) : (
                  <strong>{formatCents(res.total, res.currency, locale)}</strong>
                )}
              </p>
              <p style={{ margin: "10px 0 0", fontSize: 11, color: "#666" }}>
                {brand.address} · {brand.phone}
              </p>
            </div>
          </div>

          {/* Cupón de fidelización: se lleva impreso bajo el QR */}
          {loyalty && (
            <p style={{ marginTop: 14, fontSize: 12 }}>
              <span style={{ color: "#666" }}>
                {lang === "en" ? "Your next visit" : "Su próxima visita"}:
              </span>{" "}
              <strong style={{ letterSpacing: "0.2em", color: "#8a6f42" }}>{loyalty.code}</strong>{" "}
              — {loyalty.percent}%{" "}
              {lang === "en" ? "off the room rate, single use, valid for 6 months" : "de descuento en el alojamiento, un solo uso, válido 6 meses"}
            </p>
          )}

          <p style={{ marginTop: 18, fontSize: 10, color: "#999", borderTop: "1px solid #ddd", paddingTop: 10 }}>
            {brand.name} · {lang === "en" ? "Direct booking. No commissions." : "Reserva directa. Sin comisiones."}
          </p>
        </div>
      </div>
    </div>
  );
}
