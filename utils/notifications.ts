/**
 * Local notification scheduling.
 *
 * All functions are defensive (wrapped in try/catch, no-op on web and when
 * permission is denied) so the app never crashes if notifications are
 * unavailable — e.g. in Expo Go on newer SDKs or the iOS simulator.
 *
 * Scheduling model: we cancel everything and re-create the full daily set
 * whenever the profile changes (`rescheduleAll`). Immediate alerts (goal hit,
 * pollution) fire with a null trigger.
 */

import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { UserProfile } from "@/db/database";
import { parseTimeToMinutes } from "@/utils/calculations";

const ANDROID_CHANNEL = "hydrome-default";

let handlerSet = false;

function supported(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}

/** Configure the foreground handler, Android channel and request permission. */
export async function setupNotifications(): Promise<boolean> {
  if (!supported()) return false;
  try {
    if (!handlerSet) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      handlerSet = true;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
        name: "Hydrome",
        importance: Notifications.AndroidImportance.DEFAULT,
        lightColor: "#0077B6",
      });
    }

    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch (e) {
    console.warn("[notifications] setup failed", e);
    return false;
  }
}

/** Build daily reminder times between wake + interval and sleep. */
function reminderSlots(
  wake: string,
  sleep: string,
  everyHours: number,
): { hour: number; minute: number }[] {
  const start = parseTimeToMinutes(wake);
  let end = parseTimeToMinutes(sleep);
  if (end <= start) end += 24 * 60; // window wraps past midnight
  const step = Math.max(1, everyHours) * 60;
  const slots: { hour: number; minute: number }[] = [];
  for (let m = start + step; m < end; m += step) {
    const mm = ((m % (24 * 60)) + 24 * 60) % (24 * 60);
    slots.push({ hour: Math.floor(mm / 60), minute: mm % 60 });
  }
  return slots;
}

function offsetTime(time: string, deltaMinutes: number): { hour: number; minute: number } {
  const total = ((parseTimeToMinutes(time) + deltaMinutes) % (24 * 60) + 24 * 60) % (24 * 60);
  return { hour: Math.floor(total / 60), minute: total % 60 };
}

async function scheduleDaily(
  hour: number,
  minute: number,
  title: string,
  body: string,
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: ANDROID_CHANNEL,
    },
  });
}

export async function cancelAllReminders(): Promise<void> {
  if (!supported()) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (e) {
    console.warn("[notifications] cancel failed", e);
  }
}

/** Cancel and rebuild the full daily notification set for this profile. */
export async function rescheduleAll(user: UserProfile): Promise<void> {
  if (!supported()) return;
  try {
    const granted = await setupNotifications();
    if (!granted) return;

    await cancelAllReminders();

    // Morning kickoff — wake + 5 min.
    const morning = offsetTime(user.wake_time, 5);
    await scheduleDaily(
      morning.hour,
      morning.minute,
      "Good morning, " + user.name + " 🌊",
      "Start your day hydrated. Take a gulp!",
    );

    // Hydration reminders across the awake window.
    for (const slot of reminderSlots(user.wake_time, user.sleep_time, user.reminder_hours)) {
      await scheduleDaily(
        slot.hour,
        slot.minute,
        "Time to hydrate 💧",
        "A quick gulp keeps your avatar glowing.",
      );
    }

    // Streak nudge at noon.
    await scheduleDaily(
      12,
      0,
      "Keep your streak alive 🔥",
      "Logged any water yet today? Don't let the streak slip.",
    );

    // Night summary — 1 hour before sleep.
    const night = offsetTime(user.sleep_time, -60);
    await scheduleDaily(
      night.hour,
      night.minute,
      "Night check-in 🌙",
      "How did today go? A last sip before bed never hurts.",
    );
  } catch (e) {
    console.warn("[notifications] reschedule failed", e);
  }
}

/** Fire immediately when the user hits 100% of their goal. */
export async function notifyGoalAchieved(goalMl: number): Promise<void> {
  if (!supported()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Goal reached! 🎉",
        body: `You hit ${goalMl} ml today. Your avatar is glowing.`,
      },
      trigger: null,
    });
  } catch (e) {
    console.warn("[notifications] goal notify failed", e);
  }
}

/** Fire immediately when pollution gets serious (3+ bad drinks). */
export async function notifyPollutionAlert(badDrinkCount: number): Promise<void> {
  if (!supported()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Your water is getting murky ⚠️",
        body: `${badDrinkCount} bad drinks today. Switch to water to start clearing it.`,
      },
      trigger: null,
    });
  } catch (e) {
    console.warn("[notifications] pollution notify failed", e);
  }
}
