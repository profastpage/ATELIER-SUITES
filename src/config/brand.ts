/**
 * ═══════════════════════════════════════════════
 * CONFIGURACIÓN DE MARCA — EDITA SOLO ESTE ARCHIVO
 * para adaptar la plataforma a cada hotel cliente.
 * ═══════════════════════════════════════════════
 */
export const brand = {
  /** Nombre comercial (se usa en header, footer, emails y PWA) */
  name: "ATELIER SUITES",
  nameShort: "Atelier Suites",
  overline: "Hotel · Lima",

  /** Hero de portada */
  heroTitleLine1: "El lujo es aquello",
  heroTitleLine2: "que no se interrumpe.",
  heroOverline: "Reserva directa · Cero comisiones",
  heroTextSuffix: "suites y villas de autor. Reserve directamente con el hotel y acceda a tarifas que ninguna plataforma intermediaria puede ofrecerle.",

  /** Manifiesto */
  manifestoTitle: ["Menos plataformas.", "Más hospitalidad."],
  manifesto: [
    "Cada reserva que llega a través de un intermediario nos cuesta una comisión del 18%. Ese dinero no compra comodidad: compra intermediación. Aquí no la hay.",
    "Reserve en esta página y ese 18% vuelve a donde pertenece: a su suite, a su mesa, a su tarde en la piscina. Trato directo, humano y sin letra pequeña.",
  ],

  /** Contacto (footer) */
  address: "Malecón de Barranco, Lima, Perú",
  phone: "+51 933 667 414",
  whatsapp: "+51 933 667 414",
  whatsappDigits: "51933667414",
  email: "profastpage@gmail.com",

  /** Paleta — se inyecta como variables CSS globales */
  colors: {
    bg: "#0c0f14", // deep charcoal / midnight
    bgAlt: "#11151c",
    gold: "#b39159", // oro cepillado
    goldBright: "#d4b478",
    bone: "#e8e3d9", // blanco roto
    boneDim: "#a9a39a",
    line: "#232833",
  },

  /** Localidad para emails y calendario */
  location: "Atelier Suites, Lima",

  /**
   * DATOS DE PAGO PARA RESERVAS (adelanto garantizado).
   * Si `yape` o `account` tienen contenido, las reservas del sitio público
   * se crean como PENDING y el huésped ve estas instrucciones para pagar
   * el adelanto y registrar su N° de operación. El hotel valida y confirma
   * desde el panel (estado PENDING → CONFIRMED).
   * Déjelos vacíos para confirmar reservas al instante (sin adelanto).
   */
  payment: {
    yape: "+51 933 667 414",
    account: "Cuenta BCP en soles: 191-0000000-00",
    holder: "Atelier Suites",
    deposit: 2000, // adelanto en céntimos: S/ 20
  },
};

/** Texto del hero compuesto con el nº de suites (lo usa la home) */
export function heroText(suiteCount: number) {
  return `${suiteCount} ${brand.heroTextSuffix}`;
}
