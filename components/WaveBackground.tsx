/**
 * WaveBackground — ambient navy backdrop with two slowly breathing aqua
 * blobs, giving every screen a subtle "living water" feel without the cost
 * of a full-screen Skia canvas.
 */

import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { colors } from "@/constants/theme";

export default function WaveBackground() {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [t]);

  const blobA = useAnimatedStyle(() => ({
    opacity: 0.16 + t.value * 0.12,
    transform: [{ translateY: -20 + t.value * 40 }, { scale: 1 + t.value * 0.1 }],
  }));

  const blobB = useAnimatedStyle(() => ({
    opacity: 0.12 + (1 - t.value) * 0.12,
    transform: [{ translateY: 20 - t.value * 40 }, { scale: 1.1 - t.value * 0.1 }],
  }));

  return (
    <View
      pointerEvents="none"
      style={{ ...StyleSheetAbsoluteFill, backgroundColor: colors.background }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            top: -80,
            left: -60,
            width: 280,
            height: 280,
            borderRadius: 140,
            backgroundColor: colors.primary,
          },
          blobA,
        ]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            bottom: -100,
            right: -80,
            width: 320,
            height: 320,
            borderRadius: 160,
            backgroundColor: colors.secondary,
          },
          blobB,
        ]}
      />
    </View>
  );
}

const StyleSheetAbsoluteFill = {
  position: "absolute" as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
};
