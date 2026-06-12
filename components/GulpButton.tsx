/**
 * GulpButton — the big central call-to-action. One tap = one gulp.
 * Fires a haptic thud and a springy scale/glow pulse on press.
 */

import React from "react";
import { Pressable, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { formatVolume, type Units } from "@/utils/units";
import { colors, fonts, glow } from "@/constants/theme";

interface GulpButtonProps {
  onGulp: () => void;
  gulpSizeMl: number;
  units?: Units;
  size?: number;
}

export default function GulpButton({
  onGulp,
  gulpSizeMl,
  units = "ml",
  size = 132,
}: GulpButtonProps) {
  const scale = useSharedValue(1);
  const glowScale = useSharedValue(0.85);
  const glowOpacity = useSharedValue(0.35);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSequence(
      withSpring(0.9, { damping: 12, stiffness: 320 }),
      withSpring(1, { damping: 10, stiffness: 260 }),
    );
    glowScale.value = withSequence(
      withTiming(1.35, { duration: 220 }),
      withTiming(0.85, { duration: 360 }),
    );
    glowOpacity.value = withSequence(
      withTiming(0.7, { duration: 220 }),
      withTiming(0.35, { duration: 360 }),
    );
    onGulp();
  };

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: glowScale.value }],
  }));

  return (
    <View style={{ width: size + 60, height: size + 60, alignItems: "center", justifyContent: "center" }}>
      {/* Animated glow halo behind the button. */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.secondary,
          },
          haloStyle,
        ]}
      />
      <Pressable onPress={handlePress} hitSlop={12}>
        <Animated.View
          style={[
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors.primary,
              borderWidth: 2,
              borderColor: colors.secondary,
            },
            glow(colors.secondary, 24),
            buttonStyle,
          ]}
        >
          <Text style={{ fontFamily: fonts.bold, fontSize: 30, color: colors.white }}>
            GULP
          </Text>
          <Text
            style={{
              fontFamily: fonts.medium,
              fontSize: 14,
              color: colors.accent,
              marginTop: 2,
            }}
          >
            +{formatVolume(gulpSizeMl, units)}
          </Text>
        </Animated.View>
      </Pressable>
    </View>
  );
}
