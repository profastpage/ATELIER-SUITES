export type Lang = "es" | "en";

export const LANGS: Lang[] = ["es", "en"];

export function toLang(value?: string | null): Lang {
  return value === "en" ? "en" : "es";
}

export const dateLocale = (lang: Lang) => (lang === "en" ? "en-US" : "es-PE");

export interface Dict {
  navSuites: string;
  navBookings: string;
  navPanel: string;
  navBook: string;

  heroOverline: string;
  heroTitle1: string;
  heroTitle2: string;
  heroText: (n: number) => string;
  scroll: string;

  searchCheckIn: string;
  searchCheckOut: string;
  searchGuests: string;
  guest: (n: number) => string;
  check: string;

  manifestoOverline: string;
  manifestoTitle1: string;
  manifestoTitle2: string;
  manifesto1: string;
  manifesto2: string;
  directRate: string;

  suitesHeading: string;
  viewAll: string;
  from: string;
  perNight: string;

  footerTagline1: string;
  footerTagline2: string;
  contact: string;
  legal: string;
  cancellation: string;

  suitesOverlineAll: string;
  suitesOverlineAvail: string;
  suitesTitleAll: string;
  suitesTitleAvail: (n: number) => string;
  sizeLine: (size: number, cap: number) => string;
  noResults: string;

  suiteOverline: string;
  amenities: string;
  detailAlt: (name: string) => string;
  detailNote: string;

  bDirect: string;
  bPerNight: string;
  bUpToGuests: (cap: number) => string;
  bStepDates: string;
  bStepData: string;
  bStepConfirm: string;
  bCheckIn: string;
  bCheckOut: string;
  bGuests: string;
  bChecking: string;
  bAvailable: string;
  bUnavailable: string;
  bContinue: string;
  bVerifying: string;
  bPickDates: string;
  bTotal: string;
  bTaxes: (avg: string) => string;
  bCompleteStay: string;
  bChange: string;
  bGuestName: string;
  bEmail: string;
  bPhone: string;
  bNotes: string;
  bConfirm: string;
  bConfirming: string;
  bBack: string;
  bFooter: string;
  bExtras: string;
  night: (n: number) => string;
  guestWord: (n: number) => string;

  cConfirmed: string;
  cWelcome: string;
  cSent: string;
  cCopy: string;
  cCopied: string;
  cRef: string;
  cSuite: string;
  cDates: string;
  cNightsGuests: (n: number, g: number) => string;
  cExtras: string;
  cTotal: string;
  cNotifTitle: string;
  cNotifBody: string;
  cMyBookings: string;
  cBackHome: string;
  cNotFound: string;
  cLoading: string;
  cError: string;
  cWaRedirect: string;
  cWaButton: string;
  cWaStay: string;
  cLookupTitle: string;
  cRefPlaceholder: string;
  cRefButton: string;
  cPassButton: string;
  cPassHint: string;
  iTitle: string;
  iBody: (name: string) => string;
  iButton: string;
  lTitle: string;
  lBody: (percent: number) => string;
  lCopy: string;
  lCopied: string;
}

const es: Dict = {
  navSuites: "Suites",
  navBookings: "Mis reservas",
  navPanel: "Panel del hotel",
  navBook: "Reservar",

  heroOverline: "Reserva directa · Cero comisiones",
  heroTitle1: "El lujo es aquello",
  heroTitle2: "que no se interrumpe.",
  heroText: (n) =>
    `${n} suites y villas de autor. Reserve directamente con el hotel y acceda a tarifas que ninguna plataforma intermediaria puede ofrecerle.`,
  scroll: "Desliza",

  searchCheckIn: "Entrada",
  searchCheckOut: "Salida",
  searchGuests: "Huéspedes",
  guest: (n) => (n === 1 ? "huésped" : "huéspedes"),
  check: "Comprobar",

  manifestoOverline: "Manifiesto",
  manifestoTitle1: "Menos plataformas.",
  manifestoTitle2: "Más hospitalidad.",
  manifesto1:
    "Cada reserva que llega a través de un intermediario nos cuesta una comisión del 18%. Ese dinero no compra comodidad: compra intermediación. Aquí no la hay.",
  manifesto2:
    "Reserve en esta página y ese 18% vuelve a donde pertenece: a su suite, a su mesa, a su tarde en la piscina. Trato directo, humano y sin letra pequeña.",
  directRate: "Garantía de tarifa directa",

  suitesHeading: "Las suites",
  viewAll: "Ver todas →",
  from: "desde",
  perNight: "/noche",

  footerTagline1: "Reserva directa.",
  footerTagline2: "Sin comisiones. Sin intermediarios.",
  contact: "Contacto",
  legal: "Legal",
  cancellation: "Política de cancelación: gratuita hasta 7 días antes de la llegada.",

  suitesOverlineAll: "El inventario",
  suitesOverlineAvail: "Disponibilidad en tiempo real",
  suitesTitleAll: "Suites & Villas",
  suitesTitleAvail: (n) => `${n} ${n === 1 ? "suite disponible" : "suites disponibles"}`,
  sizeLine: (size, cap) => `${size} m² · hasta ${cap} huéspedes`,
  noResults: "No hay suites disponibles para esas fechas. Pruebe otro rango o contacte con el concierge.",

  suiteOverline: "Suite",
  amenities: "Comodidades",
  detailAlt: (name) => `${name} — detalle`,
  detailNote: "Reserva directa · Sin comisiones · Cancelación gratuita hasta 7 días antes",

  bDirect: "Reserva directa",
  bPerNight: "/ noche",
  bUpToGuests: (cap) => `hasta ${cap} huéspedes`,
  bStepDates: "Fechas",
  bStepData: "Datos",
  bStepConfirm: "Confirmar",
  bCheckIn: "Entrada",
  bCheckOut: "Salida",
  bGuests: "Huéspedes",
  bChecking: "Consultando disponibilidad…",
  bAvailable: "Disponible para sus fechas",
  bUnavailable: "No disponible · pruebe otras fechas",
  bContinue: "Continuar",
  bVerifying: "Verificando…",
  bPickDates: "Elija sus fechas para ver disponibilidad",
  bTotal: "Total",
  bTaxes: (avg) => `Impuestos incluidos · Sin cargos ocultos · ${avg} / noche`,
  bCompleteStay: "Complete su estancia",
  bChange: "Cambiar",
  bGuestName: "Nombre completo",
  bEmail: "Correo electrónico",
  bPhone: "WhatsApp (+51 933 667 414)",
  bNotes: "Peticiones especiales (opcional)",
  bConfirm: "Confirmar reserva",
  bConfirming: "Confirmando…",
  bBack: "Atrás",
  bFooter: "Confirmación inmediata por email y WhatsApp · Sin cargos ocultos",
  bExtras: "Extras",
  night: (n) => (n === 1 ? "noche" : "noches"),
  guestWord: (n) => (n === 1 ? "huésped" : "huéspedes"),

  cConfirmed: "Reserva confirmada",
  cWelcome: "Le esperamos,",
  cSent: "Se envió un correo de confirmación a tu email con el itinerario. Guarde esta página: funciona incluso sin conexión.",
  cRef: "Referencia",
  cSuite: "Suite",
  cDates: "Fechas",
  cNightsGuests: (n, g) => `${n} ${n === 1 ? "noche" : "noches"} · ${g} ${g === 1 ? "huésped" : "huéspedes"}`,
  cExtras: "Extras incluidos",
  cCopy: "Copiar código",
  cCopied: "¡Copiado!",
  cTotal: "Total",
  cNotifTitle: "Notificaciones del hotel",
  cNotifBody:
    "Active las notificaciones y obtenga un 10% de descuento en su próxima visita. Además: «Tu check-in está listo», «Su suite está preparada», ofertas de última hora. Nada de correo basura.",
  cMyBookings: "Mis reservas",
  cBackHome: "Volver al inicio",
  cNotFound: "Reserva no encontrada",
  cLoading: "Cargando reserva…",
  cError: "Error",
  cWaRedirect: "Le llevamos a WhatsApp para confirmar con el hotel…",
  cWaButton: "Abrir WhatsApp del hotel",
  cWaStay: "Ver mi reserva",
  cLookupTitle: "Encuentre su reserva",
  cRefPlaceholder: "Referencia (ej. ATS-7K3M9Q)",
  cRefButton: "Buscar reserva",
  cPassButton: "Descargar pasaporte de reserva (PDF)",
  cPassHint: "Se abre el diálogo de impresión: elija «Guardar como PDF». El QR se valida en recepción contra la reserva real.",
  iTitle: "Lleve el hotel en su celular",
  iBody: (name) => `Instale ${name} como una app: acceso instantáneo a sus reservas y notificaciones, sin tienda de aplicaciones.`,
  iButton: "Instalar la app",
  lTitle: "Su regalo para la próxima visita",
  lBody: (p) =>
    `Gracias por reservar directamente: le regalamos un ${p}% de descuento en el alojamiento de su próxima estadía. Código personal, de un solo uso, válido durante 6 meses.`,
  lCopy: "Copiar cupón",
  lCopied: "¡Cupón copiado!",
};

const en: Dict = {
  navSuites: "Suites",
  navBookings: "My bookings",
  navPanel: "Hotel panel",
  navBook: "Book now",

  heroOverline: "Book direct · Zero commission",
  heroTitle1: "Luxury is what",
  heroTitle2: "never interrupts you.",
  heroText: (n) =>
    `${n} signature suites and villas. Book directly with the hotel and unlock rates no middleman can offer.`,
  scroll: "Scroll",

  searchCheckIn: "Check-in",
  searchCheckOut: "Check-out",
  searchGuests: "Guests",
  guest: (n) => (n === 1 ? "guest" : "guests"),
  check: "Check availability",

  manifestoOverline: "Manifesto",
  manifestoTitle1: "Fewer platforms.",
  manifestoTitle2: "More hospitality.",
  manifesto1:
    "Every booking that arrives through an intermediary costs us an 18% commission. That money does not buy comfort: it buys middlemen. Here there are none.",
  manifesto2:
    "Book on this page and that 18% goes back where it belongs: to your suite, your table, your afternoon by the pool. Direct, human, no fine print.",
  directRate: "Direct-rate guarantee",

  suitesHeading: "The suites",
  viewAll: "View all →",
  from: "from",
  perNight: "/night",

  footerTagline1: "Book direct.",
  footerTagline2: "No commissions. No middlemen.",
  contact: "Contact",
  legal: "Legal",
  cancellation: "Cancellation policy: free up to 7 days before arrival.",

  suitesOverlineAll: "The collection",
  suitesOverlineAvail: "Live availability",
  suitesTitleAll: "Suites & Villas",
  suitesTitleAvail: (n) => `${n} ${n === 1 ? "suite available" : "suites available"}`,
  sizeLine: (size, cap) => `${size} m² · up to ${cap} guests`,
  noResults: "No suites available for those dates. Try another range or contact the concierge.",

  suiteOverline: "Suite",
  amenities: "Amenities",
  detailAlt: (name) => `${name} — detail`,
  detailNote: "Book direct · No commissions · Free cancellation up to 7 days before arrival",

  bDirect: "Book direct",
  bPerNight: "/ night",
  bUpToGuests: (cap) => `up to ${cap} guests`,
  bStepDates: "Dates",
  bStepData: "Details",
  bStepConfirm: "Confirm",
  bCheckIn: "Check-in",
  bCheckOut: "Check-out",
  bGuests: "Guests",
  bChecking: "Checking availability…",
  bAvailable: "Available for your dates",
  bUnavailable: "Not available · try other dates",
  bContinue: "Continue",
  bVerifying: "Checking…",
  bPickDates: "Choose your dates to see availability",
  bTotal: "Total",
  bTaxes: (avg) => `Taxes included · No hidden fees · ${avg} / night`,
  bCompleteStay: "Complete your stay",
  bChange: "Change",
  bGuestName: "Full name",
  bEmail: "Email address",
  bPhone: "WhatsApp (906 431 630 or +51…)",
  bNotes: "Special requests (optional)",
  bConfirm: "Confirm booking",
  bConfirming: "Confirming…",
  bBack: "Back",
  bFooter: "Instant confirmation by email and WhatsApp · No hidden fees",
  bExtras: "Extras",
  night: (n) => (n === 1 ? "night" : "nights"),
  guestWord: (n) => (n === 1 ? "guest" : "guests"),

  cConfirmed: "Booking confirmed",
  cWelcome: "We look forward to welcoming you,",
  cSent: "A confirmation email was sent to your inbox with the itinerary. Save this page: it works even offline.",
  cRef: "Reference",
  cSuite: "Suite",
  cDates: "Dates",
  cNightsGuests: (n, g) => `${n} ${n === 1 ? "night" : "nights"} · ${g} ${g === 1 ? "guest" : "guests"}`,
  cExtras: "Included extras",
  cCopy: "Copy code",
  cCopied: "Copied!",
  cTotal: "Total",
  cNotifTitle: "Hotel notifications",
  cNotifBody:
    "Turn on notifications and get a 10% discount on your next visit. Plus: “Your check-in is ready”, “Your suite is prepared”, last-minute offers. No spam.",
  cMyBookings: "My bookings",
  cBackHome: "Back to home",
  cNotFound: "Booking not found",
  cLoading: "Loading booking…",
  cError: "Error",
  cWaRedirect: "Taking you to WhatsApp to confirm with the hotel…",
  cWaButton: "Open hotel WhatsApp",
  cWaStay: "View my booking",
  cLookupTitle: "Find your booking",
  cRefPlaceholder: "Reference (e.g. ATS-7K3M9Q)",
  cRefButton: "Find booking",
  cPassButton: "Download reservation pass (PDF)",
  cPassHint: "The print dialog opens: choose “Save as PDF”. The QR is verified at reception against the live booking.",
  iTitle: "Take the hotel in your pocket",
  iBody: (name) => `Install ${name} as an app: instant access to your bookings and notifications, no app store needed.`,
  iButton: "Install the app",
  lTitle: "Your gift for the next visit",
  lBody: (p) =>
    `Thank you for booking directly: enjoy ${p}% off the room rate on your next stay. Personal code, single use, valid for 6 months.`,
  lCopy: "Copy coupon",
  lCopied: "Coupon copied!",
};

export const dict: Record<Lang, Dict> = { es, en };
