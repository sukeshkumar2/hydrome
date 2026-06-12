/**
 * Achievement definitions — the eight badges from the spec. The unlock
 * predicate for each lives in utils/achievements.ts (keyed by `id`).
 */

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
  /** Shame badges are styled as warnings rather than rewards. */
  shame?: boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first_sip",
    title: "First Sip",
    description: "Log your first ever water.",
    emoji: "💧",
  },
  {
    id: "seven_day_streak",
    title: "7-Day Streak",
    description: "Hit your goal 7 days straight.",
    emoji: "🔥",
  },
  {
    id: "pure_week",
    title: "Pure Week",
    description: "Zero bad drinks for 7 days.",
    emoji: "🌿",
  },
  {
    id: "early_bird",
    title: "Early Bird",
    description: "Log water within 10 min of waking.",
    emoji: "🌅",
  },
  {
    id: "flood_mode",
    title: "Flood Mode",
    description: "Hit 150% of your daily goal.",
    emoji: "🌊",
  },
  {
    id: "detox_hero",
    title: "Detox Hero",
    description: "Logged a bad drink but still hit your goal that day.",
    emoji: "🦸",
  },
  {
    id: "crystal_clear",
    title: "Crystal Clear",
    description: "30 days with zero bad drinks.",
    emoji: "💎",
  },
  {
    id: "danger_zone",
    title: "Danger Zone",
    description: "5+ bad drinks in a single day.",
    emoji: "☠️",
    shame: true,
  },
];

export const ACHIEVEMENTS_BY_ID: Record<string, AchievementDef> =
  ACHIEVEMENTS.reduce(
    (acc, a) => {
      acc[a.id] = a;
      return acc;
    },
    {} as Record<string, AchievementDef>,
  );
