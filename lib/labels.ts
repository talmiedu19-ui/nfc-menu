import type { Allergen, DietaryTag } from "./types";

export const TAG_LABELS: Record<DietaryTag, string> = {
  vegan: "טבעוני",
  vegetarian: "צמחוני",
  spicy: "חריף",
  gluten_free: "ללא גלוטן",
};

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  gluten: "גלוטן",
  milk: "חלב",
  eggs: "ביצים",
  nuts: "אגוזים",
  peanuts: "בוטנים",
  sesame: "שומשום",
  soy: "סויה",
  fish: "דגים",
  shellfish: "קשקשאים",
};

export const DAY_LABELS = [
  "ראשון",
  "שני",
  "שלישי",
  "רביעי",
  "חמישי",
  "שישי",
  "שבת",
];

const priceFormatter = new Intl.NumberFormat("he-IL", {
  style: "currency",
  currency: "ILS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(agorot: number): string {
  return priceFormatter.format(agorot / 100);
}
