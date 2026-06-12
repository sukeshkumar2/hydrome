/**
 * Pure calculation helpers — daily goal, hydration %, pollution math,
 * avatar state derivation and date utilities. No side effects, no I/O,
 * so these are trivially unit-testable.
 */

import type { Drink } from "@/constants/drinks";

// ---------------------------------------------------------------------------
// Daily goal
// ---------------------------------------------------------------------------

/** Recommended intake ~35ml per kg of body weight, rounded to 50ml, clamped. */
export function calcDailyGoalMl(weightKg: number): number {
  const raw = weightKg * 35;
  const rounded = Math.round(raw / 50) * 50;
  return Math.min(5000, Math.max(1500, rounded));
}

// ---------------------------------------------------------------------------
// Hydration
// ---------------------------------------------------------------------------

/** Volume that actually counts toward the goal for a given drink + amount. */
export function hydrationFromDrink(drink: Drink, amountMl: number): number {
  return Math.round(amountMl * drink.hydrationFactor);
}

/** 0–∞ percentage of the goal reached (can exceed 100 for "flood" mode). */
export function hydrationPercent(totalMl: number, goalMl: number): number {
  if (goalMl <= 0) return 0;
  return (totalMl / goalMl) * 100;
}

/** Avatar fill fraction 0–1 (capped — overflow handled separately). */
export function fillFraction(totalMl: number, goalMl: number): number {
  return Math.max(0, Math.min(1, hydrationPercent(totalMl, goalMl) / 100));
}

export type HydrationState = "empty" | "low" | "mid" | "high" | "full";

/** Maps hydration % to the five avatar visual states from the spec. */
export function hydrationState(percent: number): HydrationState {
  if (percent >= 100) return "full";
  if (percent >= 76) return "high";
  if (percent >= 51) return "mid";
  if (percent >= 26) return "low";
  return "empty";
}

// ---------------------------------------------------------------------------
// Pollution & purity
// ---------------------------------------------------------------------------

export const MAX_POLLUTION = 100;
export const GOAL_DECAY = 10; // % removed next day when goal is hit

/** Add a drink's pollution to the running total, clamped to [0, 100]. */
export function addPollution(current: number, drink: Drink): number {
  return clampPollution(current + drink.pollutionPercent);
}

export function clampPollution(value: number): number {
  return Math.max(0, Math.min(MAX_POLLUTION, value));
}

/**
 * Pollution carried into the next day. Hitting the goal removes GOAL_DECAY%;
 * missing it leaves pollution untouched. Matches the spec carryover example.
 */
export function nextDayPollution(
  currentPollution: number,
  goalHitToday: boolean,
): number {
  if (!goalHitToday) return clampPollution(currentPollution);
  return clampPollution(currentPollution - GOAL_DECAY);
}

/** Purity score shown to the user (inverse of pollution). */
export function purityScore(pollution: number): number {
  return Math.round(clampPollution(MAX_POLLUTION - pollution));
}

export type PollutionState = "clean" | "specks" | "murky" | "polluted";

/** Maps the day's bad-drink count to the avatar pollution visual states. */
export function pollutionState(badDrinkCount: number): PollutionState {
  if (badDrinkCount >= 4) return "polluted";
  if (badDrinkCount >= 2) return "murky";
  if (badDrinkCount >= 1) return "specks";
  return "clean";
}

/** Number of dark particles to render in the avatar water. */
export function particleCount(badDrinkCount: number, pollution: number): number {
  const fromCount = Math.min(badDrinkCount, 6) * 4;
  const fromCarry = Math.round(pollution / 12);
  return Math.min(40, fromCount + fromCarry);
}

// ---------------------------------------------------------------------------
// Dates & time
// ---------------------------------------------------------------------------

/** Local "YYYY-MM-DD" key for grouping logs by calendar day. */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayKey(): string {
  return dayKey(new Date());
}

/** Parse "HH:MM" into total minutes since midnight. */
export function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(":").map((n) => parseInt(n, 10));
  return (h || 0) * 60 + (m || 0);
}

/** Minutes in the awake window (handles wrap past midnight). */
export function awakeMinutes(wake: string, sleep: string): number {
  const w = parseTimeToMinutes(wake);
  const s = parseTimeToMinutes(sleep);
  return s > w ? s - w : 24 * 60 - w + s;
}
