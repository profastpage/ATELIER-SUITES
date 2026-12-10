// Prueba el relay de Google Apps Script.
// Uso: node scripts/test-gas.mjs [destinatario]
// Requiere GAS_WEBAPP_URL y GAS_SHARED_SECRET en .env
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.trim().startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);

const url = env.GAS_WEBAPP_URL;
const token = env.GAS_SHARED_SECRET;
const to = process.argv[2] || env.RESERVATIONS_EMAIL;

if (!url) {
  console.error("❌ Falta GAS_WEBAPP_URL en .env (pega la URL /exec de tu Web App).");
  process.exit(1);
}

console.log("→ Enviando prueba a", to);
const res = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    token,
    to,
    subject: "Prueba · Atelier Suites",
    html: `<div style="background:#0c0f14;color:#e8e3d9;font-family:Georgia,serif;padding:40px">
      <p style="letter-spacing:.35em;font-size:11px;color:#b39159">ATELIER SUITES</p>
      <h1 style="font-weight:400">El relay de correo funciona.</h1>
      <p style="font-family:Helvetica,Arial,sans-serif;color:#a9a39a">Enviado desde la web app de Google Apps Script.</p>
    </div>`,
  }),
  redirect: "follow",
});

const text = await res.text();
console.log("HTTP", res.status);
console.log(text);
try {
  const data = JSON.parse(text);
  console.log(data.ok ? "✅ Correo enviado. Revisa la bandeja de " + to : "❌ Error: " + data.error);
} catch {
  console.log("⚠️ Respuesta no JSON (revisa que el despliegue sea tipo App web y el acceso 'Cualquiera').");
}
