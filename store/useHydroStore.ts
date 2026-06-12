/**
 * Global app state (Zustand) backed by SQLite.
 *
 * The store owns the "live" view of today — totals, pollution and streak —
 * and persists every mutation through db/database.ts so state survives
 * relaunch and overnight pollution carry-over works.
 */

import { create } from "zustand";
import {
  DRINKS_BY_ID,
  WATER,
  type Drink,
} from "@/constants/drinks";
import {
  calcDailyGoalMl,
  clampPollution,
  dayKey,
  fillFraction,
  hydrationFromDrink,
  hydrationPercent,
  nextDayPollution,
  parseTimeToMinutes,
  purityScore,
} from "@/utils/calculations";
import { evaluateAchievements } from "@/utils/achievements";
import {
  countWaterLogs,
  getDayTotals,
  getFirstWaterLogTime,
  getLogsForDay,
  getMaxBadDrinksDay,
  getPreviousDailyStat,
  getPureStreakDays,
  getStreak,
  getUnlockedAchievements,
  getUser,
  initDatabase,
  insertDrinkLog,
  resetDatabase,
  unlockAchievement,
  upsertDailyStat,
  upsertUser,
  type DrinkLog,
  type UserProfile,
} from "@/db/database";
import {
  notifyGoalAchieved,
  notifyPollutionAlert,
  rescheduleAll,
} from "@/utils/notifications";
import { registerBackgroundDecay } from "@/utils/backgroundTasks";

export interface OnboardingInput {
  name: string;
  weightKg: number;
  wakeTime: string; // "HH:MM"
  sleepTime: string; // "HH:MM"
}

/** A pending celebration to surface in the global overlay (FIFO). */
export type Celebration =
  | { type: "goal" }
  | { type: "badge"; id: string };

interface HydroState {
  ready: boolean;
  user: UserProfile | null;

  // Live "today" view
  totalMl: number; // raw volume consumed today
  hydrationMl: number; // volume counting toward the goal
  carriedPollution: number; // pollution carried in from prior days
  todayPollution: number; // pollution added by today's drinks
  badDrinkCount: number;
  todayLogs: DrinkLog[];
  streak: number;
  unlockedAchievements: string[];
  /** Ids unlocked in the current session, for celebration UI. */
  justUnlocked: string[];
  /** Pending goal/badge celebrations awaiting the overlay (FIFO). */
  celebrationQueue: Celebration[];

  // Actions
  init: () => Promise<void>;
  completeOnboarding: (input: OnboardingInput) => Promise<void>;
  logDrink: (drinkId: string, amountMl: number) => Promise<void>;
  gulp: () => Promise<void>;
  quickAdd: (ml: number) => Promise<void>;
  updateSettings: (patch: Partial<UserProfile>) => Promise<void>;
  clearJustUnlocked: () => void;
  /** Pop the front celebration once the overlay has shown it. */
  dequeueCelebration: () => void;
  reset: () => Promise<void>;
}

export const useHydroStore = create<HydroState>((set, get) => ({
  ready: false,
  user: null,
  totalMl: 0,
  hydrationMl: 0,
  carriedPollution: 0,
  todayPollution: 0,
  badDrinkCount: 0,
  todayLogs: [],
  streak: 0,
  unlockedAchievements: [],
  justUnlocked: [],
  celebrationQueue: [],

  init: async () => {
    await initDatabase();
    const user = await getUser();
    const unlocked = await getUnlockedAchievements();
    set({ unlockedAchievements: unlocked });
    if (!user) {
      set({ ready: true, user: null });
      return;
    }
    const carried = await computeCarriedPollution();
    await refreshToday(set, user, carried);
    await evaluateAndUnlock(set, get);
    set({ ready: true, user, carriedPollution: carried });

    // Background scheduling — fire-and-forget so launch isn't blocked.
    void rescheduleAll(user);
    void registerBackgroundDecay();
  },

  completeOnboarding: async (input) => {
    const goal = calcDailyGoalMl(input.weightKg);
    const profile: Omit<UserProfile, "id"> = {
      name: input.name.trim(),
      weight_kg: input.weightKg,
      wake_time: input.wakeTime,
      sleep_time: input.sleepTime,
      daily_goal_ml: goal,
      gulp_size_ml: 40,
      units: "ml",
      reminder_hours: 2,
      created_at: new Date().toISOString(),
    };
    await upsertUser(profile);
    const user = await getUser();
    const carried = await computeCarriedPollution();
    await refreshToday(set, user!, carried);
    set({ user, carriedPollution: carried, ready: true });

    void rescheduleAll(user!);
    void registerBackgroundDecay();
  },

  logDrink: async (drinkId, amountMl) => {
    const { user } = get();
    if (!user) return;
    const drink: Drink = DRINKS_BY_ID[drinkId] ?? WATER;
    const hydration = hydrationFromDrink(drink, amountMl);
    const pollutionAdd = drink.pollutionPercent;
    const goal = user.daily_goal_ml;

    // Capture pre-log thresholds to detect transitions afterwards.
    const wasGoalHit = get().hydrationMl >= goal;
    const prevBadCount = get().badDrinkCount;

    await insertDrinkLog({
      drink_id: drink.id,
      category: drink.category,
      amount_ml: amountMl,
      hydration_ml: hydration,
      pollution_add: pollutionAdd,
      logged_at: new Date().toISOString(),
      day_key: dayKey(),
    });

    await refreshToday(set, user, get().carriedPollution);

    // Immediate alerts + celebration on threshold crossings.
    if (!wasGoalHit && get().hydrationMl >= goal) {
      void notifyGoalAchieved(goal);
      set({ celebrationQueue: [...get().celebrationQueue, { type: "goal" }] });
    }
    if (prevBadCount < 3 && get().badDrinkCount >= 3) {
      void notifyPollutionAlert(get().badDrinkCount);
    }

    await evaluateAndUnlock(set, get);
  },

  gulp: async () => {
    const { user, logDrink } = get();
    await logDrink(WATER.id, user?.gulp_size_ml ?? 40);
  },

  quickAdd: async (ml) => {
    await get().logDrink(WATER.id, ml);
  },

  updateSettings: async (patch) => {
    const { user } = get();
    if (!user) return;
    const next: UserProfile = { ...user, ...patch };
    await upsertUser(next);
    await refreshToday(set, next, get().carriedPollution);
    set({ user: next });

    // Profile/time/goal changes affect the reminder schedule.
    void rescheduleAll(next);
  },

  clearJustUnlocked: () => set({ justUnlocked: [] }),

  dequeueCelebration: () => set({ celebrationQueue: get().celebrationQueue.slice(1) }),

  reset: async () => {
    await resetDatabase();
    set({
      ready: true,
      user: null,
      totalMl: 0,
      hydrationMl: 0,
      carriedPollution: 0,
      todayPollution: 0,
      badDrinkCount: 0,
      todayLogs: [],
      streak: 0,
      unlockedAchievements: [],
      justUnlocked: [],
      celebrationQueue: [],
    });
  },
}));

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Pollution inherited from the most recent prior day (with goal-hit decay). */
async function computeCarriedPollution(): Promise<number> {
  const prev = await getPreviousDailyStat(dayKey());
  if (!prev) return 0;
  return nextDayPollution(prev.pollution, prev.goal_hit === 1);
}

/** Recompute today's totals from the DB, persist the rollup, push to state. */
async function refreshToday(
  set: (partial: Partial<HydroState>) => void,
  user: UserProfile,
  carried: number,
): Promise<void> {
  const key = dayKey();
  const totals = await getDayTotals(key);
  const logs = await getLogsForDay(key);

  const pollution = clampPollution(carried + totals.pollution_add);
  const goalHit = totals.hydration_ml >= user.daily_goal_ml;

  await upsertDailyStat({
    day_key: key,
    total_ml: totals.total_ml,
    goal_ml: user.daily_goal_ml,
    goal_hit: goalHit ? 1 : 0,
    bad_drink_count: totals.bad_count,
    pollution,
    purity_score: purityScore(pollution),
  });

  const streak = await getStreak();

  set({
    totalMl: totals.total_ml,
    hydrationMl: totals.hydration_ml,
    todayPollution: totals.pollution_add,
    badDrinkCount: totals.bad_count,
    todayLogs: logs,
    streak,
  });
}

/**
 * Build the achievement context from the DB plus the live "today" view,
 * unlock any newly satisfied badges, and surface them for celebration UI.
 */
async function evaluateAndUnlock(
  set: (partial: Partial<HydroState>) => void,
  get: () => HydroState,
): Promise<void> {
  const { user, hydrationMl, badDrinkCount } = get();
  if (!user) return;
  const goal = user.daily_goal_ml;

  const [totalWaterLogs, streak, pureStreakDays, maxBadDrinksDay, firstWater] =
    await Promise.all([
      countWaterLogs(),
      getStreak(),
      getPureStreakDays(),
      getMaxBadDrinksDay(),
      getFirstWaterLogTime(dayKey()),
    ]);

  // "Early bird" — first water of the day logged within 10 min of wake time.
  let earlyBirdToday = false;
  if (firstWater) {
    const logged = new Date(firstWater);
    const logMin = logged.getHours() * 60 + logged.getMinutes();
    const wakeMin = parseTimeToMinutes(user.wake_time);
    earlyBirdToday = Math.abs(logMin - wakeMin) <= 10;
  }

  const satisfied = evaluateAchievements({
    totalWaterLogs,
    streak,
    pureStreakDays,
    earlyBirdToday,
    floodToday: hydrationMl >= goal * 1.5,
    detoxHeroToday: badDrinkCount >= 1 && hydrationMl >= goal,
    maxBadDrinksDay,
  });

  const already = get().unlockedAchievements;
  const newly = satisfied.filter((id) => !already.includes(id));
  if (newly.length === 0) return;

  await Promise.all(newly.map((id) => unlockAchievement(id)));
  set({
    unlockedAchievements: [...already, ...newly],
    justUnlocked: [...get().justUnlocked, ...newly],
    celebrationQueue: [
      ...get().celebrationQueue,
      ...newly.map((id): Celebration => ({ type: "badge", id })),
    ],
  });
}

// ---------------------------------------------------------------------------
// Selectors (derived view helpers)
// ---------------------------------------------------------------------------

export const selectGoalMl = (s: HydroState): number =>
  s.user?.daily_goal_ml ?? 2000;

export const selectUnits = (s: HydroState): "ml" | "oz" =>
  s.user?.units ?? "ml";

export const selectPollution = (s: HydroState): number =>
  clampPollution(s.carriedPollution + s.todayPollution);

export const selectPurity = (s: HydroState): number =>
  purityScore(selectPollution(s));

export const selectFill = (s: HydroState): number =>
  fillFraction(s.hydrationMl, selectGoalMl(s));

export const selectPercent = (s: HydroState): number =>
  hydrationPercent(s.hydrationMl, selectGoalMl(s));

export const selectRemainingMl = (s: HydroState): number =>
  Math.max(0, selectGoalMl(s) - s.hydrationMl);
