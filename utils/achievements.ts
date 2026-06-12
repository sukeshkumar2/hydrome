/**
 * Achievement evaluation — pure logic over a snapshot context. The store
 * builds the context from the DB and calls `evaluateAchievements` after every
 * change, persisting any newly satisfied badge ids.
 *
 * Note on "Detox Hero": the spec says "logged a bad drink but fully purified
 * the same day". Bad-drink pollution only decays on subsequent days in our
 * model, so we interpret this as redemption — logged a bad drink yet still hit
 * the water goal that day.
 */

export interface AchievementContext {
  /** Total water drinks ever logged. */
  totalWaterLogs: number;
  /** Current consecutive goal-hit streak (days). */
  streak: number;
  /** Consecutive days (ending today/yesterday) with zero bad drinks. */
  pureStreakDays: number;
  /** Logged water within 10 min of wake time today. */
  earlyBirdToday: boolean;
  /** Reached ≥150% of the goal today. */
  floodToday: boolean;
  /** Logged ≥1 bad drink AND hit the goal today. */
  detoxHeroToday: boolean;
  /** Highest bad-drink count recorded in any single day. */
  maxBadDrinksDay: number;
}

type Predicate = (ctx: AchievementContext) => boolean;

const PREDICATES: Record<string, Predicate> = {
  first_sip: (c) => c.totalWaterLogs >= 1,
  seven_day_streak: (c) => c.streak >= 7,
  pure_week: (c) => c.pureStreakDays >= 7,
  early_bird: (c) => c.earlyBirdToday,
  flood_mode: (c) => c.floodToday,
  detox_hero: (c) => c.detoxHeroToday,
  crystal_clear: (c) => c.pureStreakDays >= 30,
  danger_zone: (c) => c.maxBadDrinksDay >= 5,
};

/** Returns the ids of every achievement currently satisfied by the context. */
export function evaluateAchievements(ctx: AchievementContext): string[] {
  return Object.entries(PREDICATES)
    .filter(([, predicate]) => predicate(ctx))
    .map(([id]) => id);
}
