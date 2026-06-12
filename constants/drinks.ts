/**
 * Drink catalogue — the single source of truth for classification,
 * hydration contribution and pollution impact. Referenced by the store,
 * the avatar reaction logic and the DrinkLogger UI.
 */

export type DrinkCategory = "good" | "neutral" | "bad";

export interface Drink {
  id: string;
  label: string;
  emoji: string;
  category: DrinkCategory;
  /** Fraction of the volume that counts toward the daily water goal (0–1). */
  hydrationFactor: number;
  /** Pollution added, as a percentage of the avatar pollution scale (0–100). */
  pollutionPercent: number;
  /** How many days this drink's pollution lingers before fully clearing. */
  clearsInDays: number;
  /** Hex tint applied to the avatar water when this drink is logged. */
  tint: string;
  /** Hex color for any particle this drink spawns in the avatar. */
  particle?: string;
  /** Default serving size in ml. */
  defaultSizeMl: number;
  /** Selectable serving sizes (ml) for the size picker. */
  sizes: number[];
}

// Tints/particles reference the water palette in constants/theme.ts.
export const DRINKS: Drink[] = [
  // ---------- GOOD ----------
  {
    id: "water",
    label: "Water",
    emoji: "💧",
    category: "good",
    hydrationFactor: 1.0,
    pollutionPercent: 0,
    clearsInDays: 0,
    tint: "#00B4D8",
    defaultSizeMl: 250,
    sizes: [150, 250, 500, 1000],
  },
  {
    id: "green_tea",
    label: "Green / Herbal Tea",
    emoji: "🍵",
    category: "good",
    hydrationFactor: 1.0,
    pollutionPercent: 0,
    clearsInDays: 0,
    tint: "#5BD6A0", // slight green tint
    defaultSizeMl: 250,
    sizes: [150, 250, 350],
  },
  {
    id: "milk",
    label: "Milk",
    emoji: "🥛",
    category: "good",
    hydrationFactor: 0.8, // counts 80% toward goal
    pollutionPercent: 0,
    clearsInDays: 0,
    tint: "#BFE9F5",
    defaultSizeMl: 250,
    sizes: [150, 250, 500],
  },

  // ---------- NEUTRAL / SLIGHT NEGATIVE ----------
  {
    id: "black_coffee",
    label: "Black Coffee",
    emoji: "☕",
    category: "neutral",
    hydrationFactor: 0.6,
    pollutionPercent: 5,
    clearsInDays: 1,
    tint: "#6E7BA6",
    particle: "#8A8FA3", // tiny grey particle
    defaultSizeMl: 200,
    sizes: [120, 200, 350],
  },
  {
    id: "fruit_juice_natural",
    label: "Natural Fruit Juice",
    emoji: "🧃",
    category: "neutral",
    hydrationFactor: 0.5,
    pollutionPercent: 10,
    clearsInDays: 1,
    tint: "#C9C25B",
    particle: "#E8D54A", // small yellow particle
    defaultSizeMl: 250,
    sizes: [150, 250, 350],
  },

  // ---------- BAD ----------
  {
    id: "soda",
    label: "Coke / Pepsi / Soda",
    emoji: "🥤",
    category: "bad",
    hydrationFactor: 0,
    pollutionPercent: 25,
    clearsInDays: 3,
    tint: "#1A1A2E",
    particle: "#000000",
    defaultSizeMl: 330,
    sizes: [250, 330, 500],
  },
  {
    id: "energy_drink",
    label: "Energy Drink",
    emoji: "⚡",
    category: "bad",
    hydrationFactor: 0,
    pollutionPercent: 35,
    clearsInDays: 4,
    tint: "#1A1A2E",
    particle: "#000000",
    defaultSizeMl: 250,
    sizes: [250, 500],
  },
  {
    id: "sugary_juice",
    label: "Sugary Juice",
    emoji: "🧋",
    category: "bad",
    hydrationFactor: 0,
    pollutionPercent: 15,
    clearsInDays: 2,
    tint: "#1A1A2E",
    particle: "#000000",
    defaultSizeMl: 500,
    sizes: [330, 500, 750],
  },
  {
    id: "sweetened_coffee",
    label: "Sweetened Coffee / Tea",
    emoji: "🧉",
    category: "bad",
    hydrationFactor: 0,
    pollutionPercent: 10,
    clearsInDays: 1,
    tint: "#1A1A2E",
    particle: "#000000",
    defaultSizeMl: 300,
    sizes: [200, 300, 450],
  },
];

export const DRINKS_BY_ID: Record<string, Drink> = DRINKS.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<string, Drink>,
);

export const GOOD_DRINKS = DRINKS.filter((d) => d.category === "good");
export const NEUTRAL_DRINKS = DRINKS.filter((d) => d.category === "neutral");
export const BAD_DRINKS = DRINKS.filter(
  (d) => d.category === "bad" || d.category === "neutral",
);

/** The plain-water drink used by the Gulp button and Quick Add. */
export const WATER = DRINKS_BY_ID.water;

/** Quick Add preset volumes (ml). */
export const QUICK_ADD_ML = [150, 250, 500, 1000] as const;

/** Selectable gulp sizes (ml) for Settings. */
export const GULP_SIZES = [30, 40, 50] as const;
