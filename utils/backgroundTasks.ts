/**
 * Overnight pollution decay via background fetch.
 *
 * The store applies pollution carry-over whenever the app opens, but a user
 * who skips a day should still have the rollover recorded. This registers a
 * periodic background task that materialises today's `daily_stats` row with
 * the carried-forward (and decayed) pollution from the most recent prior day.
 *
 * NOTE: `TaskManager.defineTask` runs at module load, so this module must be
 * imported once at app startup (see app/_layout.tsx).
 */

import { Platform } from "react-native";
import * as BackgroundFetch from "expo-background-fetch";
import * as TaskManager from "expo-task-manager";
import {
  getDailyStat,
  getPreviousDailyStat,
  initDatabase,
  upsertDailyStat,
} from "@/db/database";
import { dayKey, nextDayPollution, purityScore } from "@/utils/calculations";

export const DECAY_TASK = "hydrome-overnight-decay";

/**
 * Ensure today's stats row exists with pollution carried (and decayed) from
 * the previous recorded day. Idempotent — safe to run repeatedly.
 */
export async function runDailyRollover(): Promise<boolean> {
  await initDatabase();
  const today = dayKey();
  const existing = await getDailyStat(today);
  if (existing) return false; // already rolled over today

  const prev = await getPreviousDailyStat(today);
  const carried = prev ? nextDayPollution(prev.pollution, prev.goal_hit === 1) : 0;

  await upsertDailyStat({
    day_key: today,
    total_ml: 0,
    goal_ml: prev?.goal_ml ?? 2000,
    goal_hit: 0,
    bad_drink_count: 0,
    pollution: carried,
    purity_score: purityScore(carried),
  });
  return true;
}

// Define the task at module scope (required by expo-task-manager).
TaskManager.defineTask(DECAY_TASK, async () => {
  try {
    const changed = await runDailyRollover();
    return changed
      ? BackgroundFetch.BackgroundFetchResult.NewData
      : BackgroundFetch.BackgroundFetchResult.NoData;
  } catch (e) {
    console.warn("[background] decay task failed", e);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/** Register the periodic decay task. No-op on web / if already registered. */
export async function registerBackgroundDecay(): Promise<void> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return;
  try {
    const already = await TaskManager.isTaskRegisteredAsync(DECAY_TASK);
    if (already) return;
    await BackgroundFetch.registerTaskAsync(DECAY_TASK, {
      minimumInterval: 60 * 60 * 6, // ~6h; OS decides actual cadence
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch (e) {
    console.warn("[background] decay registration failed", e);
  }
}
