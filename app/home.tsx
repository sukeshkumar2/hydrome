/**
 * Home — the main screen. Reactive avatar at the center, live hydration
 * readout, purity gauge, the Gulp button, quick-add presets and an entry
 * point to the full drink logger.
 */

import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Redirect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import WaveBackground from "@/components/WaveBackground";
import GlassCard from "@/components/GlassCard";
import Avatar from "@/components/Avatar";
import GulpButton from "@/components/GulpButton";
import QuickAdd from "@/components/QuickAdd";
import PollutionBar from "@/components/PollutionBar";
import {
  selectFill,
  selectGoalMl,
  selectPercent,
  selectPollution,
  selectPurity,
  selectRemainingMl,
  selectUnits,
  useHydroStore,
} from "@/store/useHydroStore";
import { formatVolume } from "@/utils/units";
import { colors, fonts, fontSizes, radius, spacing } from "@/constants/theme";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const ready = useHydroStore((s) => s.ready);
  const user = useHydroStore((s) => s.user);
  const streak = useHydroStore((s) => s.streak);
  const badDrinkCount = useHydroStore((s) => s.badDrinkCount);
  const gulp = useHydroStore((s) => s.gulp);
  const quickAdd = useHydroStore((s) => s.quickAdd);

  const fill = useHydroStore(selectFill);
  const percent = useHydroStore(selectPercent);
  const remaining = useHydroStore(selectRemainingMl);
  const purity = useHydroStore(selectPurity);
  const pollution = useHydroStore(selectPollution);
  const goal = useHydroStore(selectGoalMl);
  const units = useHydroStore(selectUnits);

  // No profile yet → send to onboarding.
  if (ready && !user) return <Redirect href="/" />;

  return (
    <View style={{ flex: 1 }}>
      <WaveBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View>
              <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: colors.muted }}>
                {greeting()},
              </Text>
              <Text style={{ fontFamily: fonts.bold, fontSize: fontSizes.title, color: colors.text }}>
                {user?.name ?? "Friend"}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Chip label={`🔥 ${streak}`} />
              <Pressable onPress={() => router.push("/stats")}>
                <Chip label="📊" />
              </Pressable>
              <Pressable onPress={() => router.push("/achievements")}>
                <Chip label="🏆" />
              </Pressable>
              <Pressable onPress={() => router.push("/settings")}>
                <Chip label="⚙︎" />
              </Pressable>
            </View>
          </View>

          {/* Avatar */}
          <View style={{ alignItems: "center", marginTop: spacing.md }}>
            <Avatar
              fill={fill}
              pollution={pollution}
              badDrinkCount={badDrinkCount}
              size={210}
            />
          </View>

          {/* Hydration readout */}
          <View style={{ alignItems: "center", marginTop: spacing.sm }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 54, color: colors.text }}>
              {Math.round(percent)}%
            </Text>
            <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.muted }}>
              {remaining > 0
                ? `${formatVolume(remaining, units)} to reach ${formatVolume(goal, units)}`
                : `Goal reached — ${formatVolume(goal, units)} 🎉`}
            </Text>
          </View>

          {/* Purity */}
          <GlassCard style={{ marginTop: spacing.lg }} padding={16}>
            <PollutionBar purity={purity} />
          </GlassCard>

          {/* Gulp */}
          <View style={{ alignItems: "center", marginTop: spacing.lg }}>
            <GulpButton onGulp={gulp} gulpSizeMl={user?.gulp_size_ml ?? 40} units={units} />
          </View>

          {/* Quick add */}
          <View style={{ marginTop: spacing.md }}>
            <Text
              style={{
                fontFamily: fonts.medium,
                fontSize: 13,
                color: colors.muted,
                marginBottom: spacing.sm,
              }}
            >
              Quick add
            </Text>
            <QuickAdd onAdd={quickAdd} units={units} />
          </View>

          {/* Log a drink */}
          <Pressable
            onPress={() => router.push("/log")}
            style={{
              marginTop: spacing.md,
              paddingVertical: 14,
              borderRadius: radius.lg,
              alignItems: "center",
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: "rgba(144, 224, 239, 0.2)",
            }}
          >
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.accent }}>
              Log a different drink
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: radius.pill,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: "rgba(144, 224, 239, 0.2)",
      }}
    >
      <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.text }}>
        {label}
      </Text>
    </View>
  );
}
