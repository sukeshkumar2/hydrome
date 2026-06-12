/**
 * CelebrationOverlay — the global reward moment.
 *
 * Watches the store's `celebrationQueue` and, for each pending goal-hit or
 * badge unlock, drops a burst of confetti and a spring-in message card over
 * the whole app, then auto-dismisses and pops the queue. Built on Reanimated
 * (no external animation asset) so it stays on-brand and dependency-light;
 * `lottie-react-native` remains available if a richer animation is wanted.
 */

import React, { useEffect, useMemo } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useHydroStore, type Celebration } from "@/store/useHydroStore";
import { ACHIEVEMENTS_BY_ID } from "@/constants/achievements";
import { colors, fonts, glow, radius, spacing } from "@/constants/theme";

const VISIBLE_MS = 2600;
const PIECES = 28;
const REWARD_COLORS = [
  colors.secondary,
  colors.accent,
  colors.success,
  colors.white,
  colors.primary,
];
const SHAME_COLORS = [colors.danger, "#7A2840", colors.pollution, "#FF9DB0"];

export default function CelebrationOverlay() {
  const celebration = useHydroStore((s) => s.celebrationQueue[0] ?? null);
  const dequeue = useHydroStore((s) => s.dequeueCelebration);

  if (!celebration) return null;

  const key =
    celebration.type === "badge" ? `badge-${celebration.id}` : "goal";

  return <CelebrationView key={key} celebration={celebration} onDismiss={dequeue} />;
}

interface ViewProps {
  celebration: Celebration;
  onDismiss: () => void;
}

function CelebrationView({ celebration, onDismiss }: ViewProps) {
  const { width, height } = useWindowDimensions();
  const content = resolve(celebration);

  const cardScale = useSharedValue(0.8);
  const cardOpacity = useSharedValue(0);

  useEffect(() => {
    cardScale.value = withSpring(1, { damping: 12, stiffness: 200 });
    cardOpacity.value = withTiming(1, { duration: 220 });
    const t = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const palette = content.shame ? SHAME_COLORS : REWARD_COLORS;

  return (
    <Pressable
      onPress={onDismiss}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(3, 4, 94, 0.55)",
        zIndex: 1000,
      }}
    >
      {/* Confetti burst */}
      {Array.from({ length: PIECES }).map((_, i) => (
        <ConfettiPiece
          key={i}
          screenW={width}
          screenH={height}
          color={palette[i % palette.length]}
        />
      ))}

      {/* Message card */}
      <Animated.View
        style={[
          {
            width: "78%",
            maxWidth: 360,
            alignItems: "center",
            paddingVertical: spacing.xl,
            paddingHorizontal: spacing.lg,
            borderRadius: radius.xl,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: content.shame ? colors.danger : colors.secondary,
          },
          glow(content.shame ? colors.danger : colors.secondary, 28),
          cardStyle,
        ]}
      >
        <Text style={{ fontSize: 64 }}>{content.emoji}</Text>
        <Text
          style={{
            fontFamily: fonts.bold,
            fontSize: 24,
            color: content.shame ? colors.danger : colors.text,
            marginTop: spacing.sm,
            textAlign: "center",
          }}
        >
          {content.title}
        </Text>
        <Text
          style={{
            fontFamily: fonts.medium,
            fontSize: 15,
            color: colors.muted,
            marginTop: 6,
            textAlign: "center",
          }}
        >
          {content.subtitle}
        </Text>
        <Text
          style={{
            fontFamily: fonts.regular,
            fontSize: 12,
            color: colors.muted,
            marginTop: spacing.lg,
            opacity: 0.7,
          }}
        >
          Tap to dismiss
        </Text>
      </Animated.View>
    </Pressable>
  );
}

interface ConfettiProps {
  screenW: number;
  screenH: number;
  color: string;
}

function ConfettiPiece({ screenW, screenH, color }: ConfettiProps) {
  // Randomised per-piece motion, fixed for the life of this celebration.
  const startX = useMemo(() => Math.random() * screenW, [screenW]);
  const drift = useMemo(() => (Math.random() - 0.5) * 140, []);
  const size = useMemo(() => 6 + Math.random() * 8, []);
  const spin = useMemo(() => (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 360), []);
  const delay = useMemo(() => Math.random() * 350, []);
  const duration = useMemo(() => 1700 + Math.random() * 900, []);

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.out(Easing.quad) }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [-40, screenH + 40]) },
      { translateX: interpolate(progress.value, [0, 1], [0, drift]) },
      { rotate: `${progress.value * spin}deg` },
    ],
    opacity: interpolate(progress.value, [0, 0.1, 0.85, 1], [0, 1, 1, 0]),
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: startX,
          top: 0,
          width: size,
          height: size * 0.6,
          borderRadius: 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

interface Content {
  emoji: string;
  title: string;
  subtitle: string;
  shame: boolean;
}

/** Map a queued celebration to its display copy. */
function resolve(celebration: Celebration): Content {
  if (celebration.type === "goal") {
    return {
      emoji: "🎉",
      title: "Goal reached!",
      subtitle: "You hit your daily hydration goal. Beautifully done.",
      shame: false,
    };
  }
  const def = ACHIEVEMENTS_BY_ID[celebration.id];
  const shame = def?.shame === true;
  return {
    emoji: def?.emoji ?? "🏅",
    title: shame ? "Shame badge…" : "Badge unlocked!",
    subtitle: def ? `${def.title} — ${def.description}` : "New achievement",
    shame,
  };
}
