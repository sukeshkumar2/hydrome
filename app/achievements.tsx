/**
 * Achievements — the badge wall. Renders all eight definitions from
 * constants/achievements.ts, lit up when their id is in the store's
 * `unlockedAchievements`. Shame badges (Danger Zone) are styled as warnings
 * rather than rewards. Unlock progress is summarised at the top.
 */

import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import WaveBackground from "@/components/WaveBackground";
import GlassCard from "@/components/GlassCard";
import { ACHIEVEMENTS, type AchievementDef } from "@/constants/achievements";
import { useHydroStore } from "@/store/useHydroStore";
import { colors, fonts, fontSizes, radius, spacing } from "@/constants/theme";

export default function AchievementsScreen() {
  const unlocked = useHydroStore((s) => s.unlockedAchievements);

  // Reward badges count toward the headline tally; the shame badge does not.
  const rewards = ACHIEVEMENTS.filter((a) => !a.shame);
  const earned = rewards.filter((a) => unlocked.includes(a.id)).length;

  return (
    <View style={{ flex: 1 }}>
      <WaveBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48 }}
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
            }}
          >
            Achievements
          </Text>
          <Text
            style={{
              fontFamily: fonts.regular,
              fontSize: 14,
              color: colors.muted,
              marginTop: 2,
            }}
          >
            {earned} of {rewards.length} badges earned
          </Text>

          {/* Progress bar */}
          <View
            style={{
              height: 8,
              borderRadius: radius.pill,
              backgroundColor: colors.pollution,
              overflow: "hidden",
              marginTop: spacing.sm,
              marginBottom: spacing.lg,
            }}
          >
            <View
              style={{
                width: `${(earned / rewards.length) * 100}%`,
                height: "100%",
                borderRadius: radius.pill,
                backgroundColor: colors.secondary,
              }}
            />
          </View>

          {/* Badge grid */}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "space-between",
              rowGap: spacing.md,
            }}
          >
            {ACHIEVEMENTS.map((a) => (
              <Badge key={a.id} def={a} unlocked={unlocked.includes(a.id)} />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Badge({ def, unlocked }: { def: AchievementDef; unlocked: boolean }) {
  const shame = def.shame === true;
  const accent = shame ? colors.danger : colors.secondary;
  const borderColor = unlocked
    ? shame
      ? "rgba(255, 92, 122, 0.5)"
      : "rgba(0, 180, 216, 0.45)"
    : "rgba(144, 224, 239, 0.1)";

  return (
    <View style={{ width: "48%" }}>
      <GlassCard padding={16} style={{ borderColor, opacity: unlocked ? 1 : 0.55 }}>
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 40, opacity: unlocked ? 1 : 0.35 }}>
            {unlocked ? def.emoji : "🔒"}
          </Text>
          <Text
            style={{
              fontFamily: fonts.semibold,
              fontSize: 14,
              color: unlocked ? colors.text : colors.muted,
              marginTop: spacing.sm,
              textAlign: "center",
            }}
          >
            {def.title}
          </Text>
          <Text
            style={{
              fontFamily: fonts.regular,
              fontSize: 11,
              color: colors.muted,
              marginTop: 4,
              textAlign: "center",
              minHeight: 30,
            }}
          >
            {def.description}
          </Text>
          <View
            style={{
              marginTop: spacing.sm,
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: radius.pill,
              backgroundColor: unlocked ? `${accent}22` : "transparent",
            }}
          >
            <Text
              style={{
                fontFamily: fonts.semibold,
                fontSize: 10,
                letterSpacing: 0.5,
                color: unlocked ? accent : colors.muted,
              }}
            >
              {unlocked ? (shame ? "EARNED 😬" : "UNLOCKED") : "LOCKED"}
            </Text>
          </View>
        </View>
      </GlassCard>
    </View>
  );
}
