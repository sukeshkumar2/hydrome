/**
 * Onboarding — collects name, weight and wake/sleep times, previews the
 * auto-calculated daily goal, then writes the profile and routes to Home.
 */

import React, { useMemo, useState } from "react";
import {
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
import { calcDailyGoalMl } from "@/utils/calculations";
import { colors, fonts, fontSizes, glow, radius, spacing } from "@/constants/theme";

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export default function Onboarding() {
  const user = useHydroStore((s) => s.user);
  const completeOnboarding = useHydroStore((s) => s.completeOnboarding);

  const [name, setName] = useState("");
  const [weight, setWeight] = useState("");
  const [wake, setWake] = useState("07:00");
  const [sleep, setSleep] = useState("23:00");
  const [submitting, setSubmitting] = useState(false);

  const weightNum = parseFloat(weight);
  const goalPreview = useMemo(
    () => (weightNum > 0 ? calcDailyGoalMl(weightNum) : null),
    [weightNum],
  );

  // Already onboarded → skip straight to Home (after all hooks run).
  if (user) return <Redirect href="/home" />;

  const valid =
    name.trim().length > 0 &&
    weightNum >= 25 &&
    weightNum <= 300 &&
    TIME_RE.test(wake) &&
    TIME_RE.test(sleep);

  const onSubmit = async () => {
    if (!valid || submitting) return;
    setSubmitting(true);
    await completeOnboarding({
      name,
      weightKg: weightNum,
      wakeTime: wake,
      sleepTime: sleep,
    });
    router.replace("/home");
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
            contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={{ marginTop: spacing.xl, marginBottom: spacing.lg }}>
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: fontSizes.display,
                  color: colors.text,
                }}
              >
                Hydrome
              </Text>
              <Text
                style={{
                  fontFamily: fonts.regular,
                  fontSize: fontSizes.label,
                  color: colors.muted,
                  marginTop: spacing.xs,
                }}
              >
                Let's set up your hydration profile.
              </Text>
            </View>

            <GlassCard padding={20}>
              <Field label="Your name">
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Sukesh"
                  placeholderTextColor={colors.muted}
                  style={inputStyle}
                  returnKeyType="next"
                />
              </Field>

              <Field label="Weight (kg)">
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="e.g. 70"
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
            </GlassCard>

            {goalPreview != null && (
              <GlassCard style={{ marginTop: spacing.md }} padding={16}>
                <Text
                  style={{
                    fontFamily: fonts.medium,
                    fontSize: 13,
                    color: colors.muted,
                  }}
                >
                  Your daily goal
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: fontSizes.heading,
                    color: colors.accent,
                    marginTop: 2,
                  }}
                >
                  {goalPreview} ml
                </Text>
              </GlassCard>
            )}

            <Pressable
              onPress={onSubmit}
              disabled={!valid || submitting}
              style={[
                {
                  marginTop: spacing.xl,
                  paddingVertical: 16,
                  borderRadius: radius.lg,
                  alignItems: "center",
                  backgroundColor: valid ? colors.primary : colors.surface,
                  borderWidth: 1,
                  borderColor: valid ? colors.secondary : "transparent",
                },
                valid ? glow(colors.secondary, 18) : null,
              ]}
            >
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: fontSizes.label,
                  color: valid ? colors.white : colors.muted,
                }}
              >
                Start hydrating
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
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
          marginBottom: 6,
        }}
      >
        {label}
      </Text>
      {children}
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
