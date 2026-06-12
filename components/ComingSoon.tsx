/**
 * ComingSoon — shared placeholder for screens slated for later phases.
 */

import React from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import WaveBackground from "@/components/WaveBackground";
import GlassCard from "@/components/GlassCard";
import { colors, fonts, fontSizes, radius, spacing } from "@/constants/theme";

export default function ComingSoon({
  title,
  phase,
  emoji,
}: {
  title: string;
  phase: string;
  emoji: string;
}) {
  return (
    <View style={{ flex: 1 }}>
      <WaveBackground />
      <SafeAreaView style={{ flex: 1, padding: spacing.lg }}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 16, color: colors.accent }}>
            ‹ Back
          </Text>
        </Pressable>

        <View style={{ flex: 1, justifyContent: "center" }}>
          <GlassCard padding={28}>
            <Text style={{ fontSize: 44, marginBottom: spacing.sm }}>{emoji}</Text>
            <Text
              style={{
                fontFamily: fonts.bold,
                fontSize: fontSizes.heading,
                color: colors.text,
              }}
            >
              {title}
            </Text>
            <Text
              style={{
                fontFamily: fonts.regular,
                fontSize: fontSizes.body,
                color: colors.muted,
                marginTop: spacing.xs,
              }}
            >
              Coming in {phase}.
            </Text>
          </GlassCard>
        </View>
      </SafeAreaView>
    </View>
  );
}
