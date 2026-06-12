/**
 * Log Drink — good/bad drink tabs with size + custom-ml entry. A compact live
 * avatar at the top reacts instantly as drinks are logged so the user sees the
 * water rise (or murk) before leaving the screen.
 */

import React from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import WaveBackground from "@/components/WaveBackground";
import GlassCard from "@/components/GlassCard";
import Avatar from "@/components/Avatar";
import DrinkLogger from "@/components/DrinkLogger";
import { WATER } from "@/constants/drinks";
import {
  selectFill,
  selectPercent,
  selectPollution,
  selectUnits,
  useHydroStore,
} from "@/store/useHydroStore";
import { formatVolume } from "@/utils/units";
import { colors, fonts, fontSizes, spacing } from "@/constants/theme";

export default function LogScreen() {
  const logDrink = useHydroStore((s) => s.logDrink);
  const badDrinkCount = useHydroStore((s) => s.badDrinkCount);
  const totalMl = useHydroStore((s) => s.totalMl);
  const todayLogs = useHydroStore((s) => s.todayLogs);

  const fill = useHydroStore(selectFill);
  const percent = useHydroStore(selectPercent);
  const pollution = useHydroStore(selectPollution);
  const units = useHydroStore(selectUnits);

  const gulps = todayLogs.filter((l) => l.drink_id === WATER.id).length;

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
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: fontSizes.title, color: colors.text }}>
                Log a Drink
              </Text>
              <Pressable onPress={() => router.back()} hitSlop={12}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.accent }}>
                  Done
                </Text>
              </Pressable>
            </View>

            {/* Live reactive avatar + today's tallies */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.lg,
                marginTop: spacing.md,
              }}
            >
              <Avatar
                fill={fill}
                pollution={pollution}
                badDrinkCount={badDrinkCount}
                size={110}
              />
              <View style={{ flex: 1, gap: spacing.sm }}>
                <Stat label="Hydration" value={`${Math.round(percent)}%`} />
                <Stat label="Gulps today" value={`${gulps}`} />
                <Stat label="Total" value={formatVolume(totalMl, units)} />
                {badDrinkCount > 0 && (
                  <Stat label="Bad drinks" value={`${badDrinkCount}`} danger />
                )}
              </View>
            </View>

            <GlassCard style={{ marginTop: spacing.lg }} padding={18}>
              <DrinkLogger onLog={logDrink} units={units} />
            </GlassCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function Stat({
  label,
  value,
  danger,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: colors.muted }}>
        {label}
      </Text>
      <Text
        style={{
          fontFamily: fonts.semibold,
          fontSize: 14,
          color: danger ? colors.danger : colors.text,
        }}
      >
        {value}
      </Text>
    </View>
  );
}
