import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * 12 habitaciones con identidad peruana.
 * Precios en céntimos de sol (20000 = S/ 200). Escala accesible: S/ 200 – S/ 1,500.
 * 3 imágenes por habitación para que el cliente vea bien cada espacio.
 */
const suites = [
  {
    slug: "suite-barranco",
    name: "Suite Barranco",
    tagline: "El alma bohemia de Lima, a pasos.",
    description:
      "En el corazón de Barranco, rodeada de murales, cafés de especialidad y peñas criollas. Madera de demolición, textiles de Ayacucho y un balcón que mira el atardecer del puente de los Suspiros.",
    capacity: 2,
    sizeSqm: 32,
    basePrice: 20000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1920&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1920&q=80",
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1920&q=80",
    ],
    amenities: ["Balcón a Barranco", "Textiles andinos", "Café de especialidad", "Wi-Fi 6", "Smart TV", "Bicicletas gratis"],
  },
  {
    slug: "suite-miraflores",
    name: "Suite Miraflores",
    tagline: "El Malecón y el mar, siempre cerca.",
    description:
      "A dos cuadras del Malecón de Miraflores. Luz de Costa Verde, lino blanco, cerámica de Chulucanas y una terraza interior con plantas de patio limeño. Ideal para escapadas urbanas.",
    capacity: 2,
    sizeSqm: 36,
    basePrice: 26000,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=1920&q=80",
      "https://images.unsplash.com/photo-1568495248636-6432b97bd949?w=1920&q=80",
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1920&q=80",
    ],
    amenities: ["Cerca del Malecón", "Terraza interior", "Cerámica de Chulucanas", "Desayuno criolla", "Wi-Fi 6", "Aire acondicionado"],
  },
  {
    slug: "suite-malecon",
    name: "Suite Malecón",
    tagline: "Despierte con el rumor del Pacífico.",
    description:
      "Vista frontal al mar de Lima: paragliders al atardecer, ciclistas al amanecer. Ventanal de piso a techo, ducha a dos ambientes y detalle de bienvenida con chocolate de Piura.",
    capacity: 2,
    sizeSqm: 40,
    basePrice: 32000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1920&q=80",
      "https://images.unsplash.com/photo-1615874959474-d609969a20ed?w=1920&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1920&q=80",
    ],
    amenities: ["Vista al Pacífico", "Piso a techo", "Ducha doble", "Chocolate de Piura", "Smart TV", "Caja fuerte"],
  },
  {
    slug: "suite-patio-limeno",
    name: "Suite Patio Limeño",
    tagline: "Un patio de cajones de geranios, para usted.",
    description:
      "Planta baja con patio privado: geranios, una fuente pequeña y sillas de balancín. Tarugos a la vista, cocina de apoyo y complacencia de desayuno con pan de la mañana.",
    capacity: 2,
    sizeSqm: 45,
    basePrice: 40000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80",
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1920&q=80",
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&q=80",
    ],
    amenities: ["Patio privado", "Fuente y geranios", "Cocina de apoyo", "Desayuno incluido", "Pet friendly", "Silla de balancín"],
  },
  {
    slug: "suite-andina",
    name: "Suite Andina",
    tagline: "Cusco en cada textil, sin salir de Lima.",
    description:
      "Colchas de tejido de Chinchero, paredes en tono tierra y una chimenea de leña. Camas de plumón altas para las noches frescas. Mate de coca de cortesía y cielo raso de eucalipto.",
    capacity: 3,
    sizeSqm: 48,
    basePrice: 45000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1920&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1920&q=80",
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1920&q=80",
    ],
    amenities: ["Chimenea de leña", "Textiles de Chinchero", "Mate de coca", "Capacidad 3", "Desayuno incluido", "Calefacción"],
  },
  {
    slug: "suite-sillar",
    name: "Suite Sillar",
    tagline: "La blanca Arequipa, hecha habitación.",
    description:
      "Inspirada en los patios arequipeños: sillar en los detalles, un claustro de luz y arcos de medio punto. Escritorio de piedra volcánica y vista a los jardines internos.",
    capacity: 2,
    sizeSqm: 52,
    basePrice: 50000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1920&q=80",
      "https://images.unsplash.com/photo-1568495248636-6432b97bd949?w=1920&q=80",
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=1920&q=80",
    ],
    amenities: ["Detalles en sillar", "Escritorio de piedra", "Vista a jardines", "Batán de masajes", "Wi-Fi 6", "Minibar"],
  },
  {
    slug: "suite-paracas",
    name: "Suite Paracas",
    tagline: "Reserva natural, brisa y arena roja.",
    description:
      "Paleta del desierto costero: arena, sal y un azul profundo. Terraza con tumbonas orientadas a la Bahía, ducha de exterior y una copa de vino de Ica de bienvenida.",
    capacity: 3,
    sizeSqm: 58,
    basePrice: 60000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&q=80",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1920&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80",
    ],
    amenities: ["Terraza con tumbonas", "Ducha exterior", "Vino de Ica", "Capacidad 3", "Amenities de mar", "Estacionamiento"],
  },
  {
    slug: "sacro",
    name: "Suite Valle Sagrado",
    tagline: "Montañas apachetas, energía de sierra.",
    description:
      "Techo de madera de eucalipto, vista a los Andes y una bañera de cobre martillado de Cusco. Desayuno con quinua, frutas de valle y pan de maíz. Llaqtas de piedras en el jardín.",
    capacity: 2,
    sizeSqm: 62,
    basePrice: 70000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1615874959474-d609969a20ed?w=1920&q=80",
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1920&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1920&q=80",
    ],
    amenities: ["Bañera de cobre", "Vista a los Andes", "Desayuno de valle", "Chimenea", "Té de hierbas Andinas", "Balcón"],
  },
  {
    slug: "suite-amazonia",
    name: "Suite Amazonía",
    tagline: "Verde profundo, sonido de selva.",
    description:
      "Maderas claras, mosquiteros de gasa y una ducha rodeada de plantas tropicales. Frutas de Iquitos en la mesa y una hamaca abierta en el balcón. Aire acondicionado silencioso.",
    capacity: 3,
    sizeSqm: 66,
    basePrice: 80000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1920&q=80",
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1920&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1920&q=80",
    ],
    amenities: ["Balcón con hamaca", "Ducha en selva", "Frutas de Iquitos", "Capacidad 3", "A/C silencioso", "Mosquiteros"],
  },
  {
    slug: "suite-nazca",
    name: "Suite Nazca",
    tagline: "Geometría del desierto, calma absoluta.",
    description:
      "Muras abstractos inspirados en las líneas de Nazca, baño de doble lavabo y un rincón de lectura con silla longchair. La favorita de las lunas de miel discretas.",
    capacity: 2,
    sizeSqm: 70,
    basePrice: 95000,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1920&q=80",
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&q=80",
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=1920&q=80",
    ],
    amenities: ["Doble lavabo", "Rincón de lectura", "Murales de autor", "Cena romántica opcional", "Bañera doble", "A/C y calefacción"],
  },
  {
    slug: "villa-titicaca",
    name: "Villa Titicaca",
    tagline: "Tres dormitorios frente a los jardines.",
    description:
      "Villa familiar de planta baja: tres dormitorios, sala con chimenea, cocina completa y jardín con parrilla de carbón. Ideal para familias que viajan juntas por el Perú.",
    capacity: 6,
    sizeSqm: 180,
    basePrice: 120000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1920&q=80",
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1920&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&q=80",
    ],
    amenities: ["3 dormitorios", "Jardín y parrilla", "Cocina completa", "Sala con chimenea", "Estacionamiento", "Lavandería"],
  },
  {
    slug: "villa-inti",
    name: "Villa Inti",
    tagline: "La casa del sol: cuatro dormitorios y piscina.",
    description:
      "Nuestra villa mayor: cuatro dormitorios en dos plantas, piscina privada climatizada, terraza de 100 m² al atardecer limeño y servicio de anfitrión durante toda la estadía.",
    capacity: 8,
    sizeSqm: 320,
    basePrice: 150000,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1920&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80",
    ],
    amenities: ["4 dormitorios", "Piscina climatizada", "Terraza 100 m²", "Anfitrión 24h", "Chef a demanda", "Traslado incluido"],
  },
];

const extras = [
  { slug: "traslado-berlinesa", name: "Traslado privado", description: "Sedan ejecutivo con chófer, aeropuerto-hotel.", unitPrice: 12000, category: "TRANSFER" },
  { slug: "traslado-helicoptero", name: "Traslado en Helicóptero", description: "Vuelo panorámico Costa Verde desde el aeropuerto, 25 min.", unitPrice: 99000, category: "TRANSFER" },
  { slug: "spa-ritual-nocturno", name: "Ritual Spa Andino", description: "90 min de spa privado: sauna, baño de piedras calientes y masaje.", unitPrice: 39000, category: "SPA" },
  { slug: "cena-del-chef", name: "Cena Nikkei del Chef", description: "Menú degustación nikkei maridado en su terraza, para dos.", unitPrice: 55000, category: "DINING" },
  { slug: "cata-pisco", name: "Cata de Pisco Peruano", description: "Cata guiada de 5 quebradas (Quebranta, Italia, Torontel…).", unitPrice: 9000, category: "EXPERIENCE" },
  { slug: "amanecer-velero", name: "Amanecer en Velero", description: "Salida privada al alba por el Pacífico con desayuno a bordo.", unitPrice: 69000, category: "EXPERIENCE" },
];

async function main() {
  for (const s of suites) {
    const data = { ...s, currency: "PEN" };
    await prisma.suite.upsert({ where: { slug: s.slug }, update: data, create: data });
  }
  for (const e of extras) {
    await prisma.extra.upsert({ where: { slug: e.slug }, update: e, create: e });
  }
  // Retira suites antiguas que ya no forman parte del inventario (solo si no tienen reservas)
  const slugs = suites.map((s) => s.slug);
  const orphan = await prisma.suite.findMany({ where: { slug: { notIn: slugs } }, select: { id: true } });
  for (const s of orphan) {
    const hasRes = await prisma.reservation.count({ where: { suiteId: s.id } });
    if (hasRes === 0) await prisma.suite.delete({ where: { id: s.id } });
    else console.warn(`Conservada por tener reservas: ${s.id}`);
  }
  // Retira extras antiguos (solo si no están referenciados por reservas)
  const extraSlugs = extras.map((e) => e.slug);
  const orphanExtras = await prisma.extra.findMany({ where: { slug: { notIn: extraSlugs } }, select: { id: true, name: true } });
  for (const e of orphanExtras) {
    try {
      await prisma.extra.delete({ where: { id: e.id } });
    } catch {
      console.warn(`Extra conservado por tener reservas: ${e.name}`);
    }
  }
  console.log(`Seed OK: ${suites.length} suites, ${extras.length} extras`);
}

main().finally(() => prisma.$disconnect());
