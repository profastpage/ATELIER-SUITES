import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const suites = [
  {
    slug: "suite-horizonte",
    name: "Suite Horizonte",
    tagline: "El mar como única pared.",
    description:
      "Ochenta metros cuadrados de silencio frente al Mediterráneo. Ventanales de piso a techo, piedra caliza, roble blanco y una bañera exenta de piedra tallada a mano.",
    capacity: 2,
    sizeSqm: 80,
    basePrice: 154000,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1920&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1920&q=80",
    ],
    amenities: ["Vista al mar 180°", "Bañera exenta", "Terraza privada", "Mayordomo 24h", "Sonos", "Minibar de autor"],
  },
  {
    slug: "suite-atelier",
    name: "Suite Atelier",
    tagline: "Un estudio de artista con vista a la cúpula.",
    description:
      "Antiguo taller de escultor reconvertido en suite. Doble altura, luz norte, biblioteca curada y un piano de media cola. Para quienes viajan con obra en la cabeza.",
    capacity: 3,
    sizeSqm: 95,
    basePrice: 179000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=1920&q=80",
      "https://images.unsplash.com/photo-1568495248636-6432b97bd949?w=1920&q=80",
    ],
    amenities: ["Doble altura", "Piano Steinway", "Biblioteca", "Chimenea", "Ducha rainfall", "Desayuno incluido"],
  },
  {
    slug: "suite-jardin-secreto",
    name: "Suite Jardín Secreto",
    tagline: "Un patio andaluz, solo para ti.",
    description:
      "Planta baja con jardín privado de naranjos, piscina de media luna y pérgola de caña. Yeso, cerámica y sombra. La suite más discreta de la casa.",
    capacity: 2,
    sizeSqm: 70,
    basePrice: 120000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80",
      "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1920&q=80",
    ],
    amenities: ["Jardín privado", "Piscina privada", "Barra de exterior", "Cena a la parrilla", "Hamacas de autor"],
  },
  {
    slug: "suite-mirador",
    name: "Suite Mirador",
    tagline: "El Pacífico, a sus pies.",
    description:
      "En el borde del acantilado, con ventanal de esquina y terraza de madera suspendida sobre el mar. Amanecer sobre la costa peruana, bañera de piedra y servicio de mayordomo discreto.",
    capacity: 2,
    sizeSqm: 65,
    basePrice: 137500,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1920&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1920&q=80",
    ],
    amenities: ["Vista al Pacífico", "Terraza suspendida", "Bañera de piedra", "Desayuno incluido", "Wi-Fi 6", "Smart TV"],
  },
  {
    slug: "suite-terraza",
    name: "Suite Terraza",
    tagline: "Su propia terraza sobre la ciudad.",
    description:
      "Dos ambientes y una terraza privada de 40 m² con piscina de inmersión y salón exterior. Pensada para estancias largas, con cocina de apoyo y office independiente.",
    capacity: 3,
    sizeSqm: 85,
    basePrice: 204000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80",
    ],
    amenities: ["Terraza privada 40 m²", "Piscina de inmersión", "Cocina de apoyo", "Sala de estar", "Vista panorámica", "Servicio de habitaciones"],
  },
  {
    slug: "suite-loft",
    name: "Suite Loft",
    tagline: "Luz, altura y silencio.",
    description:
      "Un loft de doble altura con mezzanine de descanso, escritorio de trabajo y ventanales orientados al este. La opción más ágil para viajes de negocio y escapadas cortas.",
    capacity: 2,
    sizeSqm: 55,
    basePrice: 104000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1615874959474-d609969a20ed?w=1920&q=80",
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1920&q=80",
    ],
    amenities: ["Doble altura", "Escritorio de trabajo", "Ducha rainfall", "Cafetera de especialidad", "Wi-Fi 6", "Check-in exprés"],
  },
  {
    slug: "villa-palmeras",
    name: "Villa Palmeras",
    tagline: "Para familias que no negocian el espacio.",
    description:
      "Villa de tres dormitorios con jardín de palmeras, parrilla, piscina climatizada y sala de juegos. Ideal para familias o grupos pequeños que buscan privacidad sin salir del hotel.",
    capacity: 6,
    sizeSqm: 260,
    basePrice: 408000,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=1920&q=80",
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1920&q=80",
    ],
    amenities: ["3 dormitorios", "Piscina climatizada", "Jardín y parrilla", "Sala de juegos", "Cocina equipada", "Estacionamiento privado"],
  },
  {
    slug: "villa-ultimas-luz",
    name: "Villa Última Luz",
    tagline: "La casa entera. El sol entero.",
    description:
      "Villa independiente de dos plantas con cuatro dormitorios, cocina de chef, celler y terraza de 120 m² orientada al atardecer. Servicio de chef y mayordomo incluidos.",
    capacity: 8,
    sizeSqm: 420,
    basePrice: 575000,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1920&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1920&q=80",
    ],
    amenities: ["Chef privado", "Piscina infinita", "Celler", "Gimnasio", "Coche eléctrico incluido", "spa privado"],
  },
];

const extras = [
  { slug: "traslado-berlinesa", name: "Traslado en Berlina", description: "Mercedes S-Class con chófer, aeropuerto-hotel.", unitPrice: 26000, category: "TRANSFER" },
  { slug: "traslado-helicoptero", name: "Traslado en Helicóptero", description: "Traslado panorámico desde el aeropuerto, 25 min.", unitPrice: 158000, category: "TRANSFER" },
  { slug: "spa-ritual-nocturno", name: "Ritual Spa Nocturno", description: "90 min de spa privado después del cierre: sauna, baño hamanom y masaje.", unitPrice: 54000, category: "SPA" },
  { slug: "cena-del-chef", name: "Cena del Chef (7 tiempos)", description: "Menú degustación maridado en tu terraza, para dos.", unitPrice: 74000, category: "DINING" },
  { slug: "catas-vino", name: "Cata Vertical Privada", description: "Cata guiada de 6 añadas en la bodega del hotel.", unitPrice: 40000, category: "EXPERIENCE" },
  { slug: "amanecer-velero", name: "Amanecer en Velero", description: "Salida privada al alba con desayuno a bordo.", unitPrice: 100000, category: "EXPERIENCE" },
];

async function main() {
  for (const s of suites) {
    const data = { ...s, currency: "PEN" };
    await prisma.suite.upsert({ where: { slug: s.slug }, update: data, create: data });
  }
  for (const e of extras) {
    await prisma.extra.upsert({ where: { slug: e.slug }, update: e, create: e });
  }
  console.log("Seed completado OK");
}

main().finally(() => prisma.$disconnect());

