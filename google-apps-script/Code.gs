/**
 * ═══════════════════════════════════════════════════════════════
 * ATELIER SUITES — Relay de correo con Google Apps Script
 * ═══════════════════════════════════════════════════════════════
 * Envía los emails de confirmación usando tu Gmail (gratis, hasta
 * ~100/día o 1.500/día con Workspace). El backend Next.js le pasa
 * el asunto y el HTML ya diseñado; este script solo lo envía y
 * registra cada envío en una hoja de cálculo (opcional).
 *
 * ─── INSTALACIÓN (5 minutos) ───
 * 1. Entra en https://script.google.com → Nuevo proyecto
 * 2. Pega este archivo completo (Code.gs)
 * 3. Cambia SECRET_TOKEN por una clave secreta que tú elijas
 * 4. Implementar → Nueva implementación → tipo: App web
 *      - Ejecutar como: Yo
 *      - Quién tiene acceso: Cualquier persona
 * 5. Autoriza los permisos (Gmail + Sheets)
 * 6. Copia la URL de la web app y ponla en el .env del proyecto:
 *      GAS_WEBAPP_URL="https://script.google.com/macros/s/XXXX/exec"
 *      GAS_SHARED_SECRET="la-misma-clave-del-paso-3"
 * ────────────────────────────────────────────────────────────────
 */

const SECRET_TOKEN = "cambia-esta-clave";

/**
 * POST: recibe { token, to, subject, html, log? } y envía el correo.
 * El backend Next.js construye el HTML premium (src/lib/mailer.ts);
 * este script es SOLO el remitente, para no necesitar SMTP de pago.
 */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);

    if (body.token !== SECRET_TOKEN) {
      return _json({ ok: false, error: "Token inválido" });
    }
    if (!body.to || !body.subject || !body.html) {
      return _json({ ok: false, error: "Faltan to/subject/html" });
    }

    // Envío real del correo
    MailApp.sendEmail({
      to: body.to,
      subject: body.subject,
      htmlBody: body.html,
      name: "Atelier Suites",
      replyTo: "reservas@atelier-suites.com",
    });

    // Registro opcional en Google Sheets (crea una hoja llamada "Log")
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      if (ss) {
        const sheet = ss.getSheetByName("Log") || ss.insertSheet("Log");
        if (sheet.getLastRow() === 0) {
          sheet.appendRow(["Fecha", "Destinatario", "Asunto", "Estado"]);
        }
        sheet.appendRow([new Date(), body.to, body.subject, "SENT"]);
      }
    } catch (sheetErr) {
      // Sin hoja vinculada no pasa nada: el correo ya se envió
    }

    return _json({ ok: true });
  } catch (err) {
    return _json({ ok: false, error: String(err) });
  }
}

/** GET: ping de verificación para comprobar que el relay está vivo */
function doGet(e) {
  return _json({ ok: true, service: "atelier-mail-relay" });
}

function _json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
