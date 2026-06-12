/**
 * GlassCard — frosted glass surface used across the app. Wraps content in a
 * blurred, translucent card with a soft aqua border and blue glow.
 */

import React from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { colors, radius } from "@/constants/theme";

interface GlassCardProps {
  children: React.ReactNode;
  intensity?: number;
  style?: StyleProp<ViewStyle>;
  padding?: number;
}

export default function GlassCard({
  children,
  intensity = 40,
  style,
  padding = 18,
}: GlassCardProps) {
  return (
    <View
      style={[
        {
          borderRadius: radius.lg,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: "rgba(144, 224, 239, 0.18)",
          backgroundColor: "rgba(10, 17, 112, 0.35)",
        },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint="dark"
        style={{ padding, backgroundColor: "rgba(3, 4, 94, 0.25)" }}
      >
        {children}
      </BlurView>
    </View>
  );
}
