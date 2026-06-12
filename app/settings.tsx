/**
 * Settings — edit the hydration profile and app preferences.
 *
 * Text fields (name / weight / wake / sleep) are committed together with an
 * explicit Save; changing weight live-recalculates the daily goal. Discrete
 * toggles (gulp size, reminder interval, units) apply immediately via
 * `updateSettings`, which also reschedules notifications. "Reset all data"
 * wipes the database and returns to onboarding.
 */

import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Redirect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import WaveBackground from "@/components/WaveBackground";
import GlassCard from "@/components/GlassCard";
import TimeField from "@/components/TimeField";
import { useHydroStore } from "@/store/useHydroStore";
import { GULP_SIZES } from "@/constants/drinks";
import { calcDailyGoalMl } from "@/utils/calculations";
import { formatVolume } from "@/utils/units";
import { colors, fonts, fontSizes, glow, radius, spacing } from "@/constants/theme";

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const REMINDER_OPTIONS = [1, 2, 3, 4] as const;

export default function SettingsScreen() {
  const ready = useHydroStore((s) => s.ready);
  const user = useHydroStore((s) => s.user);
  const updateSettings = useHydroStore((s) => s.updateSettings);
  const reset = useHydroStore((s) => s.reset);

  // Editable copies of the text fields (others apply immediately).
  const [name, setName] = useState(user?.name ?? "");
  const [weight, setWeight] = useState(user ? String(user.weight_kg) : "");
  const [wake, setWake] = useState(user?.wake_time ?? "07:00");
  const [sleep, setSleep] = useState(user?.sleep_time ?? "23:00");
  const [saving, setSaving] = useState(false);

  // No profile (e.g. after a reset) → back to onboarding.
  if (ready && !user) return <Redirect href="/" />;
  if (!user) return null;

  const weightNum = parseFloat(weight);
  const weightValid = weightNum >= 25 && weightNum <= 300;
  const goalPreview = weightValid ? calcDailyGoalMl(weightNum) : user.daily_goal_ml;

  const fieldsValid =
    name.trim().length > 0 &&
    weightValid &&
    TIME_RE.test(wake) &&
    TIME_RE.test(sleep);

  const dirty =
    name.trim() !== user.name ||
    weightNum !== user.weight_kg ||
    wake !== user.wake_time ||
    sleep !== user.sleep_time;

  const onSaveProfile = async () => {
    if (!fieldsValid || !dirty || saving) return;
    setSaving(true);
    await updateSettings({
      name: name.trim(),
      weight_kg: weightNum,
      daily_goal_ml: calcDailyGoalMl(weightNum),
      wake_time: wake,
      sleep_time: sleep,
    });
    setSaving(false);
  };

  const onReset = () => {
    Alert.alert(
      "Reset all data?",
      "This permanently erases your profile, every logged drink and all achievements. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Erase everything",
          style: "destructive",
          onPress: async () => {
            await reset();
            router.replace("/");
          },
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <WaveBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Text style={{ fontFamily: fonts.medium, fontSize: 16, color: colors.accent }}>
                ‹ Back
              </Text>
            </Pressable>
            <Text
              style={{
                fontFamily: fonts.bold,
                fontSize: fontSizes.heading,
                color: colors.text,
                marginTop: spacing.sm,
                marginBottom: spacing.lg,
              }}
            >
              Settings
            </Text>

            {/* Profile */}
            <SectionLabel>Profile</SectionLabel>
            <GlassCard padding={20}>
              <Field label="Your name">
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name"
                  placeholderTextColor={colors.muted}
                  style={inputStyle}
                />
              </Field>

              <Field label="Weight (kg)">
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="70"
                  placeholderTextColor={colors.muted}
                  keyboardType="numeric"
                  style={inputStyle}
                />
              </Field>

              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <Field label="Wake time" style={{ flex: 1 }}>
                  <TimeField value={wake} onChange={setWake} />
                </Field>
                <Field label="Sleep time" style={{ flex: 1 }}>
                  <TimeField value={sleep} onChange={setSleep} />
                </Field>
              </View>

              {/* Live goal readout */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: spacing.xs,
                  marginBottom: spacing.md,
                }}
              >
                <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.muted }}>
                  Daily goal
                </Text>
                <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.accent }}>
                  {formatVolume(goalPreview, user.units)}
                </Text>
              </View>

              <Pressable
                onPress={onSaveProfile}
                disabled={!fieldsValid || !dirty || saving}
                style={[
                  {
                    paddingVertical: 14,
                    borderRadius: radius.lg,
                    alignItems: "center",
                    backgroundColor:
                      fieldsValid && dirty ? colors.primary : colors.surface,
                    borderWidth: 1,
                    borderColor:
                      fieldsValid && dirty ? colors.secondary : "transparent",
                  },
                  fieldsValid && dirty ? glow(colors.secondary, 14) : null,
                ]}
              >
                <Text
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: 15,
                    color: fieldsValid && dirty ? colors.white : colors.muted,
                  }}
                >
                  {dirty ? "Save changes" : "Saved"}
                </Text>
              </Pressable>
            </GlassCard>

            {/* Preferences */}
            <SectionLabel style={{ marginTop: spacing.lg }}>Preferences</SectionLabel>
            <GlassCard padding={20}>
              <Field label="Gulp size">
                <ChipRow
                  options={GULP_SIZES.map((g) => ({
                    key: g,
                    label: formatVolume(g, user.units),
                  }))}
                  selected={user.gulp_size_ml}
                  onSelect={(g) => updateSettings({ gulp_size_ml: g })}
                />
              </Field>

              <Field label="Remind me every">
                <ChipRow
                  options={REMINDER_OPTIONS.map((h) => ({
                    key: h,
                    label: h === 1 ? "1 hr" : `${h} hrs`,
                  }))}
                  selected={user.reminder_hours}
                  onSelect={(h) => updateSettings({ reminder_hours: h })}
                />
              </Field>

              <Field label="Units" style={{ marginBottom: 0 }}>
                <ChipRow
                  options={[
                    { key: "ml", label: "Milliliters" },
                    { key: "oz", label: "Ounces" },
                  ]}
                  selected={user.units}
                  onSelect={(u) => updateSettings({ units: u })}
                />
              </Field>
            </GlassCard>

            {/* Appearance */}
            <SectionLabel style={{ marginTop: spacing.lg }}>Appearance</SectionLabel>
            <GlassCard padding={18}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <View style={{ flex: 1, paddingRight: spacing.md }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.text }}>
                    Dark mode
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.regular,
                      fontSize: 12,
                      color: colors.muted,
                      marginTop: 2,
                    }}
                  >
                    Hydrome is dark by design. A light theme is on the roadmap.
                  </Text>
                </View>
                {/* Locked-on switch — honest placeholder until a light theme ships. */}
                <View
                  style={{
                    width: 48,
                    height: 28,
                    borderRadius: radius.pill,
                    backgroundColor: colors.primary,
                    padding: 3,
                    alignItems: "flex-end",
                    justifyContent: "center",
                    opacity: 0.6,
                  }}
                >
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 11,
                      backgroundColor: colors.text,
                    }}
                  />
                </View>
              </View>
            </GlassCard>

            {/* Danger zone */}
            <SectionLabel style={{ marginTop: spacing.lg }}>Danger zone</SectionLabel>
            <Pressable
              onPress={onReset}
              style={{
                paddingVertical: 14,
                borderRadius: radius.lg,
                alignItems: "center",
                backgroundColor: "rgba(255, 92, 122, 0.12)",
                borderWidth: 1,
                borderColor: "rgba(255, 92, 122, 0.4)",
              }}
            >
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.danger }}>
                Reset all data
              </Text>
            </Pressable>

            <Text
              style={{
                fontFamily: fonts.regular,
                fontSize: 12,
                color: colors.muted,
                textAlign: "center",
                marginTop: spacing.md,
              }}
            >
              Member since {user.created_at.slice(0, 10)}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

function SectionLabel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <Text
      style={[
        {
          fontFamily: fonts.semibold,
          fontSize: 12,
          letterSpacing: 1,
          textTransform: "uppercase",
          color: colors.muted,
          marginBottom: spacing.sm,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

function Field({
  label,
  children,
  style,
}: {
  label: string;
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
      <Text
        style={{
          fontFamily: fonts.medium,
          fontSize: 13,
          color: colors.muted,
          marginBottom: 8,
        }}
      >
        {label}
      </Text>
      {children}
    </View>
  );
}

/** Single-select pill row. Generic over the option key type. */
function ChipRow<T extends string | number>({
  options,
  selected,
  onSelect,
}: {
  options: { key: T; label: string }[];
  selected: T;
  onSelect: (key: T) => void;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
      {options.map((opt) => {
        const active = opt.key === selected;
        return (
          <Pressable
            key={String(opt.key)}
            onPress={() => onSelect(opt.key)}
            style={[
              {
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: radius.pill,
                backgroundColor: active ? colors.primary : colors.surface,
                borderWidth: 1,
                borderColor: active ? colors.secondary : "rgba(144, 224, 239, 0.18)",
              },
              active ? glow(colors.secondary, 10) : null,
            ]}
          >
            <Text
              style={{
                fontFamily: fonts.semibold,
                fontSize: 14,
                color: active ? colors.white : colors.text,
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const inputStyle = {
  backgroundColor: "rgba(3, 4, 94, 0.5)",
  borderRadius: radius.md,
  borderWidth: 1,
  borderColor: "rgba(144, 224, 239, 0.2)",
  paddingHorizontal: 14,
  paddingVertical: 12,
  color: colors.text,
  fontFamily: fonts.medium,
  fontSize: fontSizes.body,
};
