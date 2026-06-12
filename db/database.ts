/**
 * SQLite persistence layer (expo-sqlite async API).
 *
 * Exposes a thin set of typed queries used by the Zustand store. All schema
 * lives in `initDatabase()`; keep CLAUDE.md §11 in sync with any changes.
 */

import * as SQLite from "expo-sqlite";
import { dayKey } from "@/utils/calculations";

export interface UserProfile {
  id: 1;
  name: string;
  weight_kg: number;
  wake_time: string; // "HH:MM"
  sleep_time: string; // "HH:MM"
  daily_goal_ml: number;
  gulp_size_ml: number;
  units: "ml" | "oz";
  reminder_hours: number;
  created_at: string;
}

export interface DrinkLog {
  id: number;
  drink_id: string;
  category: string;
  amount_ml: number;
  hydration_ml: number;
  pollution_add: number;
  logged_at: string;
  day_key: string;
}

export interface DailyStat {
  day_key: string;
  total_ml: number;
  goal_ml: number;
  goal_hit: number; // 0 | 1
  bad_drink_count: number;
  pollution: number;
  purity_score: number;
}

const DB_NAME = "hydrome.db";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

/** Create tables if they don't exist. Safe to call on every launch. */
export async function initDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS user (
      id             INTEGER PRIMARY KEY CHECK (id = 1),
      name           TEXT NOT NULL,
      weight_kg      REAL NOT NULL,
      wake_time      TEXT NOT NULL,
      sleep_time     TEXT NOT NULL,
      daily_goal_ml  INTEGER NOT NULL,
      gulp_size_ml   INTEGER NOT NULL DEFAULT 40,
      units          TEXT NOT NULL DEFAULT 'ml',
      reminder_hours INTEGER NOT NULL DEFAULT 2,
      created_at     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS drink_logs (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      drink_id      TEXT NOT NULL,
      category      TEXT NOT NULL,
      amount_ml     INTEGER NOT NULL,
      hydration_ml  INTEGER NOT NULL,
      pollution_add REAL NOT NULL DEFAULT 0,
      logged_at     TEXT NOT NULL,
      day_key       TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_drink_logs_day ON drink_logs (day_key);

    CREATE TABLE IF NOT EXISTS daily_stats (
      day_key         TEXT PRIMARY KEY,
      total_ml        INTEGER NOT NULL DEFAULT 0,
      goal_ml         INTEGER NOT NULL,
      goal_hit        INTEGER NOT NULL DEFAULT 0,
      bad_drink_count INTEGER NOT NULL DEFAULT 0,
      pollution       REAL NOT NULL DEFAULT 0,
      purity_score    REAL NOT NULL DEFAULT 100
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id          TEXT PRIMARY KEY,
      unlocked_at TEXT
    );
  `);
}

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export async function getUser(): Promise<UserProfile | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<UserProfile>(
    "SELECT * FROM user WHERE id = 1",
  );
  return row ?? null;
}

export async function upsertUser(
  user: Omit<UserProfile, "id" | "created_at"> &
    Partial<Pick<UserProfile, "created_at">>,
): Promise<void> {
  const db = await getDb();
  const created = user.created_at ?? new Date().toISOString();
  await db.runAsync(
    `INSERT INTO user
       (id, name, weight_kg, wake_time, sleep_time, daily_goal_ml, gulp_size_ml, units, reminder_hours, created_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name=excluded.name,
       weight_kg=excluded.weight_kg,
       wake_time=excluded.wake_time,
       sleep_time=excluded.sleep_time,
       daily_goal_ml=excluded.daily_goal_ml,
       gulp_size_ml=excluded.gulp_size_ml,
       units=excluded.units,
       reminder_hours=excluded.reminder_hours`,
    [
      user.name,
      user.weight_kg,
      user.wake_time,
      user.sleep_time,
      user.daily_goal_ml,
      user.gulp_size_ml,
      user.units,
      user.reminder_hours,
      created,
    ],
  );
}

// ---------------------------------------------------------------------------
// Drink logs
// ---------------------------------------------------------------------------

export async function insertDrinkLog(
  log: Omit<DrinkLog, "id">,
): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO drink_logs
       (drink_id, category, amount_ml, hydration_ml, pollution_add, logged_at, day_key)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      log.drink_id,
      log.category,
      log.amount_ml,
      log.hydration_ml,
      log.pollution_add,
      log.logged_at,
      log.day_key,
    ],
  );
  return result.lastInsertRowId;
}

export async function getLogsForDay(key: string): Promise<DrinkLog[]> {
  const db = await getDb();
  return db.getAllAsync<DrinkLog>(
    "SELECT * FROM drink_logs WHERE day_key = ? ORDER BY logged_at ASC",
    [key],
  );
}

export interface DayTotals {
  total_ml: number;
  hydration_ml: number;
  pollution_add: number;
  bad_count: number;
}

export async function getDayTotals(key: string): Promise<DayTotals> {
  const db = await getDb();
  const row = await db.getFirstAsync<DayTotals>(
    `SELECT
       COALESCE(SUM(amount_ml), 0)      AS total_ml,
       COALESCE(SUM(hydration_ml), 0)   AS hydration_ml,
       COALESCE(SUM(pollution_add), 0)  AS pollution_add,
       COALESCE(SUM(CASE WHEN category = 'bad' THEN 1 ELSE 0 END), 0) AS bad_count
     FROM drink_logs WHERE day_key = ?`,
    [key],
  );
  return row ?? { total_ml: 0, hydration_ml: 0, pollution_add: 0, bad_count: 0 };
}

// ---------------------------------------------------------------------------
// Daily stats
// ---------------------------------------------------------------------------

export async function getDailyStat(key: string): Promise<DailyStat | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<DailyStat>(
    "SELECT * FROM daily_stats WHERE day_key = ?",
    [key],
  );
  return row ?? null;
}

/** Most recent prior day's stats (used to carry pollution forward). */
export async function getPreviousDailyStat(
  beforeKey: string,
): Promise<DailyStat | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<DailyStat>(
    "SELECT * FROM daily_stats WHERE day_key < ? ORDER BY day_key DESC LIMIT 1",
    [beforeKey],
  );
  return row ?? null;
}

export async function upsertDailyStat(stat: DailyStat): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO daily_stats
       (day_key, total_ml, goal_ml, goal_hit, bad_drink_count, pollution, purity_score)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(day_key) DO UPDATE SET
       total_ml=excluded.total_ml,
       goal_ml=excluded.goal_ml,
       goal_hit=excluded.goal_hit,
       bad_drink_count=excluded.bad_drink_count,
       pollution=excluded.pollution,
       purity_score=excluded.purity_score`,
    [
      stat.day_key,
      stat.total_ml,
      stat.goal_ml,
      stat.goal_hit,
      stat.bad_drink_count,
      stat.pollution,
      stat.purity_score,
    ],
  );
}

export async function getRecentDailyStats(limit = 30): Promise<DailyStat[]> {
  const db = await getDb();
  return db.getAllAsync<DailyStat>(
    "SELECT * FROM daily_stats ORDER BY day_key DESC LIMIT ?",
    [limit],
  );
}

/** Count consecutive goal-hit days ending today (or yesterday if today open). */
export async function getStreak(): Promise<number> {
  const stats = await getRecentDailyStats(366);
  const today = dayKey();
  let streak = 0;
  for (const s of stats) {
    // Allow the current (in-progress) day not to break the streak.
    if (s.day_key === today && s.goal_hit === 0) continue;
    if (s.goal_hit === 1) streak += 1;
    else break;
  }
  return streak;
}

// ---------------------------------------------------------------------------
// Achievements
// ---------------------------------------------------------------------------

export async function getUnlockedAchievements(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string }>(
    "SELECT id FROM achievements WHERE unlocked_at IS NOT NULL",
  );
  return rows.map((r) => r.id);
}

/** Mark an achievement unlocked (no-op if already recorded). */
export async function unlockAchievement(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO achievements (id, unlocked_at) VALUES (?, ?)
     ON CONFLICT(id) DO UPDATE SET unlocked_at = COALESCE(achievements.unlocked_at, excluded.unlocked_at)`,
    [id, new Date().toISOString()],
  );
}

// ---------------------------------------------------------------------------
// Stats aggregates
// ---------------------------------------------------------------------------

export async function countWaterLogs(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM drink_logs WHERE drink_id = 'water'",
  );
  return row?.n ?? 0;
}

/** Earliest water log timestamp for a day, or null. */
export async function getFirstWaterLogTime(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ logged_at: string }>(
    "SELECT logged_at FROM drink_logs WHERE day_key = ? AND drink_id = 'water' ORDER BY logged_at ASC LIMIT 1",
    [key],
  );
  return row?.logged_at ?? null;
}

export async function getMaxBadDrinksDay(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ m: number }>(
    "SELECT COALESCE(MAX(bad_drink_count), 0) AS m FROM daily_stats",
  );
  return row?.m ?? 0;
}

export interface BadDrinkFrequency {
  drink_id: string;
  count: number;
}

/** Lifetime counts per bad/neutral drink type, most frequent first. */
export async function getBadDrinkFrequency(): Promise<BadDrinkFrequency[]> {
  const db = await getDb();
  return db.getAllAsync<BadDrinkFrequency>(
    `SELECT drink_id, COUNT(*) AS count
       FROM drink_logs
      WHERE category IN ('bad', 'neutral')
      GROUP BY drink_id
      ORDER BY count DESC`,
  );
}

/** Consecutive recorded days with zero bad drinks, ending at the latest day. */
export async function getPureStreakDays(): Promise<number> {
  const stats = await getRecentDailyStats(366);
  let streak = 0;
  for (const s of stats) {
    if (s.bad_drink_count === 0) streak += 1;
    else break;
  }
  return streak;
}

/** Wipe all data — used by Settings "reset". */
export async function resetDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM drink_logs;
    DELETE FROM daily_stats;
    DELETE FROM achievements;
    DELETE FROM user;
  `);
}
