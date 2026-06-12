/**
 * Unit display helpers.
 *
 * Volumes are *always* stored in millilitres (DB, store, drink presets). This
 * module converts to the user's chosen display unit for presentation, and back
 * to ml for the one place the user types a free amount (the custom-amount
 * input). Keep all ml↔oz math here so it stays consistent app-wide.
 */

export type Units = "ml" | "oz";

/** US fluid ounce. */
export const ML_PER_OZ = 29.5735;

export function mlToOz(ml: number): number {
  return ml / ML_PER_OZ;
}

/** Parse a user-typed amount in the active unit back into whole millilitres. */
export function toMl(amount: number, units: Units): number {
  return units === "oz" ? Math.round(amount * ML_PER_OZ) : Math.round(amount);
}

/** Ounces rounded to 1 decimal, dropping a trailing ".0" (e.g. "8.5", "1"). */
function ozLabel(ml: number): string {
  const oz = Math.round(mlToOz(ml) * 10) / 10;
  return Number.isInteger(oz) ? String(oz) : oz.toFixed(1);
}

/**
 * Plain readout form for the main numbers — no litre abbreviation.
 * "2450 ml" / "82.9 oz".
 */
export function formatVolume(ml: number, units: Units): string {
  if (units === "oz") return `${ozLabel(ml)} oz`;
  return `${Math.round(ml)} ml`;
}

/**
 * Compact chip/preset form. In ml mode, volumes ≥ 1 L abbreviate to litres.
 * "250 ml" / "1 L" / "33.8 oz".
 */
export function formatVolumeShort(ml: number, units: Units): string {
  if (units === "oz") return `${ozLabel(ml)} oz`;
  return ml >= 1000 ? `${+(ml / 1000).toFixed(2)} L` : `${Math.round(ml)} ml`;
}

/** Short unit word for placeholders, e.g. "Custom oz". */
export function unitWord(units: Units): string {
  return units;
}
