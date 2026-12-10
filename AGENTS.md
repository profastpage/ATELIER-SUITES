# AGENTS.md — FASTPAGE PRO / ATELIER SUITES

Protocolo de desarrollo para el proyecto **Atelier Suites** (plataforma de reservas de hotel ultra-premium en Lima, Perú; modelo de reserva directa, sin comisiones; UI bilingüe ES/EN; PWA; Web Push; email vía Google Apps Script; WhatsApp +51 933 667 414).

---

## 1. CONFIGURACIÓN DE EJECUCIÓN

- **Modo: CONFIRMAR** para funcionalidades complejas o cambios estructurales.
- **Modo: DIRECTO** solo para ajustes cosméticos o tareas menores.

## 2. COMANDOS

| Comando | Uso |
|---|---|
| `npm run dev:clean` | Dev con Turbopack en `http://localhost:9005` (borra `.next` primero) |
| `npm run build` | `prisma generate && next build` |
| `npm start` | Servidor de producción (`next start`) |
| `npx tsc --noEmit` | TypeScript sin emit |
| `npm run db:push` | Aplicar schema a PostgreSQL (Neon; `directUrl` = `DATABASE_URL_UNPOOLED`) |
| `npm run db:seed` | Upsert de suites y extras (precios) |
| `npm run vapid` | Generar claves VAPID |

## 3. REGLAS ESTRUCTURALES (NO HACER)

- No reescribir archivos enteros si solo se requiere modificar una función (edición quirúrgica).
- No borrar funciones existentes, variables de entorno ni comentarios de documentación.
- No crear archivos monolíticos mayores a 200 líneas (modularizar y separar responsabilidades).
- No instalar dependencias npm pesadas o redundantes sin previa autorización.
- No inventar rutas, endpoints, esquemas de BD o claves que no existan en el proyecto.
- No usar estilos inline ni CSS puro si el proyecto está configurado con Tailwind CSS.

## 4. REGLAS DE CONVENIÓN DEL PROYECTO

### Diseño
- Cero bordes redondos: nada puede superar 4px de radio (regla forzada en `src/app/globals.css`).
- Estilo editorial oscuro con acentos dorados (paleta definida en `globals.css`).

### Precios y moneda
- Todo es PEN (soles). `basePrice`/`unitPrice`/`total` son enteros en céntimos.
- Nunca mostrar centavos crudos ni `PEN 4950`; usar `money()` / `formatCents()` (renderizan `S/ 1,450`).
- Cálculo de precios en el servidor, nunca confiar en el cliente.

### Fechas y zonas horarias
- Fechas se guardan como UTC midnight del día calendario; toda la visualización/formateo usa `timeZone: "UTC"` (evita desfase de un día).
- La validación de "hoy" contra la zona del hotel (`HOTEL_TIMEZONE`, default `America/Lima`).

### i18n
- Idioma por cookie `lang` (`es` | `en`); middleware redirige `?lang=`.
- Toda UI debe estar bilingüe (ES/EN) — sin fugas de strings ES en páginas EN.
- Errores de API bilingües: el cliente envía `lang` en el body POST.

### Datos y auth
- Admin: auth Bearer con token (`Admin123` en dev; `ADMIN_TOKEN` en prod; si falta → 503).
- Rate limit en `POST /api/reservations`: 6 peticiones / 10 min por IP (en memoria; en serverless usar Redis).
- Panel admin: español por diseño.
- Reserva pública por referencia: `GET /api/reservations?ref=XXXX` expone solo datos públicos (no incluye `guestEmail`/`guestPhone`).

### WhatsApp y push
- WhatsApp: redirect click-to-chat `https://wa.me/51933667414` (mensaje prellenado). Cloud API opcional (`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`).
- Push (VAPID): suscripción vinculada al email del huésped vía `sessionStorage` (`res-email:<ref>`).
- PWA: `sw.js` con `VERSION` constante; caché `atelier-static-vX`; offline page.

## 5. ESTRUCTURA DEL PROYECTO

```
src/app/          páginas (/, /suites, /suites/[slug], /account, /booking/confirmation, /admin, /offline) + api routes
src/components/   componentes (Header, Footer, SuiteBookingPanel, BookingSearch, PushSubscribe, ScrollProgress, ...)
src/lib/          mailer, whatsapp, push, availability, utils (formatDate, money, localDay), i18n
src/config/brand.ts   configuración de marca (nombre, ubicación, WhatsApp)
prisma/schema.prisma, prisma/seed.ts, google-apps-script/ (relay de email), scripts/
```

## 6. VERIFICACIÓN ANTES DE DAR POR HECHO

1. `npx tsc --noEmit` sin errores.
2. `npm run build` sin errores de build.
3. Flujo E2E local: reserva vía API (ES y EN) → confirmación por referencia → enlace wa.me y botón push.
4. Verificar precios en soles (`S/`) en UI, emails y WhatsApp.

## 7. ESPECIFICACIÓN DEL REQUERIDO (plantilla)

### 📌 CONTEXTO DEL PROYECTO
- Cliente / Proyecto: Atelier Suites (FASTPAGE PRO)
- Stack: Next.js 15, React 19, TypeScript, Tailwind CSS v4, Prisma + SQLite (dev), web-push, zod
- Entorno: Desarrollo Local (producción futura en Vercel/PostgreSQL)

### 🚨 PROBLEMA Y SOLUCIÓN
[Describir el problema y la solución técnica requerida]

### 🛑 REGLAS DE ARQUITECTURA
Ver sección 3.

### 🧩 REFERENCIA
[Fragmento de código relevante o schema]
