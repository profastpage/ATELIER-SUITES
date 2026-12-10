# 🏨 ATELIER SUITES — Plantilla de Reservas para Hoteles Boutique

Sistema de reservas directo para hoteles boutique: Next.js 15 + React 19 + Tailwind v4 + Prisma + **PostgreSQL en Neon**, con panel admin, disponibilidad en tiempo real, emails, WhatsApp, Web Push y PWA. Bilingüe ES/EN.

> **Modelo de negocio:** reserva directa sin comisiones de intermediarios (Booking se lleva 15–20%; este sistema se paga solo en 1–2 meses por hotel).

---

## 1. Stack y arquitectura

```
src/app/           páginas (/, /suites, /suites/[slug], /account, /booking/confirmation, /admin, /offline) + API routes
src/components/    Header, Footer, SuiteBookingPanel, BookingSearch, PushSubscribe, ...
src/lib/           prisma, mailer, whatsapp, push, availability, utils (money, formatDate, localDay), i18n
src/config/brand.ts    ← TODO lo del cliente se cambia aquí (nombre, colores, textos, contacto)
prisma/schema.prisma   modelo de datos (Suite, Extra, Reservation, PushSubscription, Block)
nuevo-cliente.ps1      script que clona la plantilla para un hotel nuevo
```

- **Precios:** enteros en céntimos, siempre PEN. Renderizar con `money()`/`formatCents()` → `S/ 1,450`. Cálculo SOLO en servidor.
- **Fechas:** UTC midnight + `timeZone: "UTC"`. Validación de "hoy" contra `America/Lima`.
- **Disponibilidad:** transacción serializable con re-chequeo de solapes (imposible doble-reserva).
- **BD:** Neon Postgres. `DATABASE_URL` (pooled) para la app; `DATABASE_URL_UNPOOLED` (direct) para migraciones vía `directUrl`.

## 2. Crear un hotel nuevo (flujo de plantilla)

```powershell
# 1. Clonar la plantilla (copia, genera brand.ts y .env del cliente)
.\nuevo-cliente.ps1 -Nombre "Hotel Miramar" -Puerto 9006 -Oro "#b39159" -Whatsapp "https://wa.me/51933667414"

# 2. Base de datos Neon del cliente (cuenta del cliente o la tuya por proyecto)
cd C:\dev\CLIENTES\HotelMiramar
neon login
neon init          # crea/vincula proyecto y escribe DATABASE_URL en .env
npx prisma db push
npx tsx prisma/seed.ts

# 3. Personalizar contenido
#    - src/config/brand.ts   → nombre, textos, colores, dirección, contacto
#    - prisma/seed.ts        → suites y extras reales del hotel (nombre, m², capacidad, precios)
#    - fotos                 → reemplazar imágenes (Unsplash por defecto)

# 4. Verificar en local
npm run dev:clean          # http://localhost:9006
npx tsc --noEmit && npm run build

# 5. Desplegar
git init + push a GitHub → importar en Vercel
# En Vercel: DATABASE_URL (pooled), DATABASE_URL_UNPOOLED, ADMIN_TOKEN, VAPID_*, NEXT_PUBLIC_APP_URL, etc.
```

## 3. Variables de entorno (checklist Vercel)

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Neon pooled (app) |
| `DATABASE_URL_UNPOOLED` | Neon direct (migraciones) |
| `ADMIN_TOKEN` | Contraseña del panel `/admin` (¡nunca `Admin123` en producción!) |
| `NEXT_PUBLIC_APP_URL` | Dominio público (`https://hotel.com`) |
| `RESERVATIONS_EMAIL` / `MAIL_FROM` | Destino de copias / remitente |
| `GAS_WEBAPP_URL` / `GAS_SHARED_SECRET` | Relay de email vía Google Apps Script |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_SUBJECT` | Web Push (`npm run vapid` genera claves) |
| `WHATSAPP_PHONE_NUMBER_ID` / `WHATSAPP_ACCESS_TOKEN` | WhatsApp Cloud API (opcional) |
| `WHATSAPP_CONCIERGE_LINK` | Enlace wa.me del hotel |
| `HOTEL_TIMEZONE` | Default `America/Lima` |

## 4. Panel admin (`/admin`)

- Login con `ADMIN_TOKEN` (sesión 12h). Panel en español por diseño.
- Reservas en tiempo real + próximas llegadas + envío de notificaciones push.
- Automático diario 09:00: push «Tu check-in está listo» a las llegadas del día (`/api/cron/guest-reminders`).

## 5. Verificación antes de entregar a un cliente

1. `npx tsc --noEmit` sin errores.
2. `npm run build` sin errores.
3. E2E: reserva vía web (ES y EN) → aparece en panel admin → email de confirmación → enlace wa.me → botón push.
4. Precios en `S/` correctos en UI, emails y WhatsApp.
5. Cambiar `ADMIN_TOKEN` del cliente a un valor fuerte (32+ caracteres).

## 6. Pendiente para la siguiente versión

- [ ] Pagos en línea (Culqi para Perú / Stripe internacional): crear reserva PENDING → webhook confirma → CONFIRMED.
- [ ] Sincronización iCal con Booking/Airbnb (evitar sobreventa entre canales).
- [ ] QR/código de barras en la confirmación.
- [ ] Multi-idioma adicional (PT para frontera brasileña).
