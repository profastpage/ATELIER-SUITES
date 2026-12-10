import type { Lang } from "@/lib/i18n";

interface SuiteText {
  name: string;
  tagline: string;
  description: string;
  amenities: string[];
}

/** Traducciones inglesas del contenido editorial (la BD está en español). */
const suiteEn: Record<string, SuiteText> = {
  "suite-horizonte": {
    name: "Suite Horizonte",
    tagline: "The sea as your only wall.",
    description:
      "Eighty square metres of silence facing the Pacific. Floor-to-ceiling windows, limestone, pale oak and a hand-carved freestanding stone bath.",
    amenities: ["180° ocean view", "Freestanding bath", "Private terrace", "24h butler", "Sonos", "Signature minibar"],
  },
  "suite-atelier": {
    name: "Suite Atelier",
    tagline: "An artist's studio overlooking the dome.",
    description:
      "A former sculptor's workshop turned suite. Double height, north light, a curated library and a baby grand piano. For those who travel with a work in mind.",
    amenities: ["Double height", "Steinway piano", "Library", "Fireplace", "Rainfall shower", "Breakfast included"],
  },
  "suite-jardin-secreto": {
    name: "Suite Jardín Secreto",
    tagline: "A secret courtyard, just for you.",
    description:
      "Ground floor with a private orange-tree garden, a crescent pool and a cane pergola. Lime plaster, ceramics and shade. The most discreet suite in the house.",
    amenities: ["Private garden", "Private pool", "Outdoor bar", "Poolside dinner", "Designer hammocks"],
  },
  "suite-mirador": {
    name: "Suite Mirador",
    tagline: "The Pacific at your feet.",
    description:
      "On the cliff edge, with a corner window and a wooden terrace suspended over the sea. Sunrise over the Peruvian coast, a stone bath and discreet butler service.",
    amenities: ["Pacific view", "Suspended terrace", "Stone bath", "Breakfast included", "Wi-Fi 6", "Smart TV"],
  },
  "suite-terraza": {
    name: "Suite Terraza",
    tagline: "Your own terrace above the city.",
    description:
      "Two rooms and a private 40 m² terrace with a plunge pool and outdoor lounge. Made for long stays, with a support kitchen and independent office.",
    amenities: ["Private 40 m² terrace", "Plunge pool", "Support kitchen", "Living room", "Panoramic view", "Room service"],
  },
  "suite-loft": {
    name: "Suite Loft",
    tagline: "Light, height and silence.",
    description:
      "A double-height loft with a sleeping mezzanine, a work desk and east-facing windows. The most agile option for business trips and short escapes.",
    amenities: ["Double height", "Work desk", "Rainfall shower", "Specialty coffee maker", "Wi-Fi 6", "Express check-in"],
  },
  "villa-palmeras": {
    name: "Villa Palmeras",
    tagline: "For families who won't compromise on space.",
    description:
      "A three-bedroom villa with a palm garden, barbecue, heated pool and games room. Ideal for families or small groups seeking privacy without leaving the hotel.",
    amenities: ["3 bedrooms", "Heated pool", "Garden & barbecue", "Games room", "Fully equipped kitchen", "Private parking"],
  },
  "villa-ultimas-luz": {
    name: "Villa Última Luz",
    tagline: "The whole house. The whole sun.",
    description:
      "A detached two-storey villa with four bedrooms, a chef's kitchen, cellar and a 120 m² sunset-facing terrace. Chef and butler service included.",
    amenities: ["Private chef", "Infinity pool", "Cellar", "Gym", "Electric car included", "Private spa"],
  },
};

const extraEn: Record<string, { name: string; description: string }> = {
  "traslado-berlinesa": { name: "Sedan Transfer", description: "Mercedes S-Class with chauffeur, airport–hotel." },
  "traslado-helicoptero": { name: "Helicopter Transfer", description: "Scenic transfer from the airport, 25 min." },
  "spa-ritual-nocturno": {
    name: "Night Spa Ritual",
    description: "90 min of private spa after closing: sauna, hammam and massage.",
  },
  "cena-del-chef": { name: "Chef's Dinner (7 courses)", description: "Paired tasting menu on your terrace, for two." },
  "catas-vino": { name: "Private Vertical Tasting", description: "Guided tasting of 6 vintages in the hotel cellar." },
  "amanecer-velero": { name: "Sunrise Sail", description: "Private dawn departure with breakfast on board." },
};

export function suiteText(
  slug: string,
  lang: Lang,
  fallback: { name: string; tagline: string; description: string; amenities: string[] },
) {
  if (lang === "en" && suiteEn[slug]) return suiteEn[slug];
  return fallback;
}

export function extraText(
  slug: string,
  lang: Lang,
  fallback: { name: string; description: string },
) {
  if (lang === "en" && extraEn[slug]) return extraEn[slug];
  return fallback;
}
