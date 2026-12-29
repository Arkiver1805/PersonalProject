export interface LocationThemePalette {
  surface: string;
  nested: string;
  border: string;
  accent: string;
  accentSoft: string;
}

export const DEFAULT_LOCATION_THEME: LocationThemePalette = {
  surface: "#141517",
  nested: "#1B1C1F",
  border: "#2C2E33",
  accent: "#E09F3E",
  accentSoft: "rgba(224, 159, 62, 0.16)",
};

export const LOCATION_THEMES: Record<string, LocationThemePalette> = {
  "tropical-island": {
    surface: "#0E1A1E",
    nested: "#13242A",
    border: "#1F3840",
    accent: "#3B9EA8",
    accentSoft: "rgba(59, 158, 168, 0.18)",
  },
  "dense-jungle": {
    surface: "#101A14",
    nested: "#16241B",
    border: "#233A2B",
    accent: "#4E8C57",
    accentSoft: "rgba(78, 140, 87, 0.18)",
  },
  "scorching-outback": {
    surface: "#1C1210",
    nested: "#261815",
    border: "#3D2621",
    accent: "#C96A42",
    accentSoft: "rgba(201, 106, 66, 0.18)",
  },
  "arid-desert": {
    surface: "#1A1610",
    nested: "#241E16",
    border: "#3A3022",
    accent: "#C99A45",
    accentSoft: "rgba(201, 154, 69, 0.18)",
  },
  "pine-coastline": {
    surface: "#12181B",
    nested: "#182125",
    border: "#27343A",
    accent: "#5B8794",
    accentSoft: "rgba(91, 135, 148, 0.18)",
  },
  "alpine-valley": {
    surface: "#11161C",
    nested: "#171F28",
    border: "#263342",
    accent: "#5F8BB5",
    accentSoft: "rgba(95, 139, 181, 0.18)",
  },
  "volcanic-highlands": {
    surface: "#141416",
    nested: "#1C1C20",
    border: "#2E2E34",
    accent: "#9A6B5C",
    accentSoft: "rgba(154, 107, 92, 0.18)",
  },
  "bamboo-riverbank": {
    surface: "#111813",
    nested: "#18221B",
    border: "#26362B",
    accent: "#6A9955",
    accentSoft: "rgba(106, 153, 85, 0.18)",
  },
  "savanna-riverbed": {
    surface: "#181511",
    nested: "#211D17",
    border: "#362E24",
    accent: "#B5894A",
    accentSoft: "rgba(181, 137, 74, 0.18)",
  },
};

export interface LocationData {
  id: string;
  name: string;
  tags: string[];
  description: string;
  image: string;
  stats: {
    shelter: { rating: "Low" | "Moderate" | "High"; value: number };
    foraging: { rating: "Low" | "Moderate" | "High"; value: number };
    water: { rating: "Scarce" | "Limited" | "Abundant"; value: number };
    risk: { label: string; severity: "low" | "moderate" | "high" };
    difficulty: string; // e.g., "3.5 / 5 (Moderate)"
  };
}

export const LOCATIONS: LocationData[] = [
  {
    id: "tropical-island",
    name: "Tropical Island",
    tags: ["HUMID", "COASTAL", "MONSOON"],
    description:
      "White-sand beaches, turquoise lagoons, and sudden tropical squalls. Castaways must balance shelter-building against ocean foraging while navigating hidden coves.",
    image: "/images/locations/tropical-island.png",
    stats: {
      shelter: { rating: "Moderate", value: 3 },
      foraging: { rating: "High", value: 5 },
      water: { rating: "Limited", value: 2 },
      risk: { label: "Monsoon Squalls", severity: "moderate" },
      difficulty: "3.5 / 5 (Moderate)",
    },
  },
  {
    id: "dense-jungle",
    name: "Dense Jungle",
    tags: ["STEAMY", "CANOPY", "WILDLIFE"],
    description:
      "Thick emerald canopy, winding riverbeds, and relentless humidity. Secret trails make idol hunts treacherous and camp paranoia run high.",
    image: "/images/locations/dense-jungle.png",
    stats: {
      shelter: { rating: "Moderate", value: 3 },
      foraging: { rating: "Moderate", value: 3 },
      water: { rating: "Abundant", value: 5 },
      risk: { label: "Tropical Parasites", severity: "moderate" },
      difficulty: "3.8 / 5 (Challenging)",
    },
  },
  {
    id: "scorching-outback",
    name: "Scorching Outback",
    tags: ["ARID", "DUSTY", "EXTREME HEAT"],
    description:
      "Red-earth canyons, sparse waterholes, and blistering midday sun. Physical endurance is tested to the limit before tribal council.",
    image: "/images/locations/scorching-outback.png",
    stats: {
      shelter: { rating: "Low", value: 1 },
      foraging: { rating: "Low", value: 1 },
      water: { rating: "Scarce", value: 1 },
      risk: { label: "Extreme Heat", severity: "high" },
      difficulty: "4.5 / 5 (Hard)",
    },
  },
  {
    id: "arid-desert",
    name: "Arid Desert",
    tags: ["DRY", "WINDSWEPT", "FREEZING NIGHTS"],
    description:
      "Endless golden dunes where temperatures plummet after sundown. Only the most resourceful strategists survive the elements.",
    image: "/images/locations/arid-desert.png",
    stats: {
      shelter: { rating: "Low", value: 1 },
      foraging: { rating: "Low", value: 1 },
      water: { rating: "Scarce", value: 1 },
      risk: { label: "Sandstorms & Cold Nights", severity: "high" },
      difficulty: "4.2 / 5 (Hard)",
    },
  },
  {
    id: "pine-coastline",
    name: "Pine Coastline",
    tags: ["TEMPERATE", "TIMBER", "TIDAL"],
    description:
      "Pebble beaches backed by evergreen forests. Plenty of firewood and shellfish keep tribes going, though cold rain and heavy fog test camp morale.",
    image: "/images/locations/pine-coastline.png",
    stats: {
      shelter: { rating: "High", value: 4 },
      foraging: { rating: "Moderate", value: 3 },
      water: { rating: "Abundant", value: 5 },
      risk: { label: "Hypothermia & Cold Rain", severity: "moderate" },
      difficulty: "3.2 / 5 (Moderate)",
    },
  },
  {
    id: "alpine-valley",
    name: "Alpine Valley",
    tags: ["CRISP", "FOREST", "FRESHWATER"],
    description:
      "Pine-lined mountain lakes and grassy valleys fed by glacial streams. Mild days and brisk nights reward organized shelter-building and steady fire care.",
    image: "/images/locations/alpine-valley.png",
    stats: {
      shelter: { rating: "High", value: 4 },
      foraging: { rating: "Moderate", value: 3 },
      water: { rating: "Abundant", value: 5 },
      risk: { label: "Cold Night Temps", severity: "moderate" },
      difficulty: "3.1 / 5 (Moderate)",
    },
  },
  {
    id: "bamboo-riverbank",
    name: "Bamboo Riverbank",
    tags: ["TROPICAL", "FRESHWATER", "RESOURCE-RICH"],
    description:
      "Wide riverbanks lined with towering bamboo groves. Fast-growing timber makes shelter construction easy, while rising water levels force smart camp placement.",
    image: "/images/locations/bamboo-riverbank.png",
    stats: {
      shelter: { rating: "High", value: 5 },
      foraging: { rating: "High", value: 4 },
      water: { rating: "Abundant", value: 5 },
      risk: { label: "Flash Floods", severity: "moderate" },
      difficulty: "2.5 / 5 (Favorable)",
    },
  },
  {
    id: "savanna-riverbed",
    name: "Savanna Riverbed",
    tags: ["DRY", "SEASONAL", "WILDLIFE"],
    description:
      "Sun-baked scrubland clustered around a permanent watering hole. Scarce shade and open sightlines make camp life tense, with no easy place for quiet talks.",
    image: "/images/locations/savanna-riverbed.png",
    stats: {
      shelter: { rating: "Moderate", value: 2 },
      foraging: { rating: "Moderate", value: 3 },
      water: { rating: "Limited", value: 2 },
      risk: { label: "Predator Encounters", severity: "moderate" },
      difficulty: "3.7 / 5 (Challenging)",
    },
  },
];
