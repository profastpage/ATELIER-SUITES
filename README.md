# Atelier Suites — Plataforma de reservas ultra premium

PWA de reserva directa (reemplaza a Booking/Expedia) para un hotel ultra premium.
Diseño editorial oscuro con acentos en oro cepillado. **Regla de oro: cero bordes
redondos** — impuesto globalmente en `globals.css` (`border-radius: 0 !important`).

## Stack

- **Frontend:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4
- **Backend/DB:** Node.js · Prisma ORM · PostgreSQL
- **PWA:** `manifest.json` + Service Worker (`public/sw.js`) con caché offline
- **Push real:** Web Push API con claves VAPID (`web-push`)
- **Notificaciones:** Nodemailer (email + Google Calendar) · WhatsApp Cloud API (Meta)

## Puesta en marcha

```bash
cp .env.example .env          # configure las variables
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=atelier postgres:16
npm install
npx prisma db push
npm run db:seed               # 4 suites + 6 extras de up-selling
npm run vapid                 # genera claves VAPID → cópielas al .env
npm run dev
```

## Notificaciones reales (cero simulaciones)

1. **Web Push (VAPID):** ejecute `npm run vapid`, copie `VAPID_PUBLIC_KEY` /
   `VAPID_PRIVATE_KEY` al servidor y `NEXT_PUBLIC_VAPID_PUBLIC_KEY` al cliente.
   El huésped se suscribe en la página de confirmación (`PushSubscribe`).
   Para enviar: `POST /api/push/send` con `Authorization: Bearer <ADMIN_TOKEN>` y
   `{ "title": "Tu check-in está listo", "body": "…" }`.
2. **Email:** configure SMTP (`SMTP_*`). El correo incluye itinerario, política del
   hotel y botón *Añadir a Google Calendar* (enlace `calendar.google.com/render?action=TEMPLATE`).
3. **WhatsApp:** configure `WHATSAPP_PHONE_NUMBER_ID` y `WHATSAPP_ACCESS_TOKEN`
   (Meta WhatsApp Cloud API). El mensaje incluye el resumen y el enlace al concierge.

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/availability?checkIn&checkOut&guests` | Suites disponibles en tiempo real |
| GET | `/api/availability/calendar` | Calendario (30 días) de disponibilidad |
| POST | `/api/reservations` | Crea reserva + dispara email, WhatsApp y Push |
| GET | `/api/reservations?ref=` | Consulta pública por referencia |
| POST | `/api/push/subscribe` | Guarda suscripción push del navegador |
| POST | `/api/push/send` | Envía push real (admin) |
| GET/PATCH | `/api/admin/reservations` | Panel del hotel |

## Pagos

La reserva se crea `CONFIRMED` y lista para integrar Stripe: sustituya el estado
inicial por `PENDING` y confirme en el webhook (`checkout.session.completed`) con
`STRIPE_SECRET_KEY`. El precio siempre se calcula **en el servidor**.

## Diseño

- Fondos `#0c0f14` (deep charcoal) / `#0a0e1a` (midnight), acentos `#b39159` (oro cepillado)
- Tipografía: Cormorant Garamond (títulos) · Inter (cuerpo)
- Grid asimétrico (12 columnas), full-bleed, mobile-first
- Bordes rectos garantizados por CSS global — ninguna tarjeta redonda
