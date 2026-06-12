/**
 * Avatar — the reactive centerpiece.
 *
 * A Skia human silhouette that fills with water from feet to head as the user
 * hydrates, and grows murky with drifting dark particles as pollution rises.
 * Driven by Reanimated shared values for the wave motion and fill transition.
 */

import React, { useEffect, useMemo } from "react";
import { View } from "react-native";
import {
  Canvas,
  Group,
  Path,
  Skia,
  LinearGradient,
  vec,
  Blur,
  type SkPath,
} from "@shopify/react-native-skia";
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { colors } from "@/constants/theme";

interface AvatarProps {
  /** Hydration fill fraction 0–1. */
  fill: number;
  /** Pollution level 0–100. */
  pollution: number;
  /** Number of bad drinks logged today (drives particle density). */
  badDrinkCount: number;
  /** Water tint (defaults to Sky Blue). */
  tint?: string;
  /** Canvas width in px. Height is derived from it. */
  size?: number;
}

const RATIO = 1.55; // height / width

/** Builds the human silhouette as a single fillable Skia path. */
function buildSilhouette(W: number, H: number): SkPath {
  const p = Skia.Path.Make();
  const cx = W * 0.5;

  // Head
  p.addCircle(cx, H * 0.11, W * 0.15);
  // Neck
  p.addRRect(
    Skia.RRectXY(Skia.XYWHRect(W * 0.43, H * 0.16, W * 0.14, H * 0.06), 6, 6),
  );
  // Torso
  p.addRRect(
    Skia.RRectXY(
      Skia.XYWHRect(W * 0.29, H * 0.2, W * 0.42, H * 0.36),
      W * 0.14,
      W * 0.14,
    ),
  );
  // Arms
  p.addRRect(
    Skia.RRectXY(
      Skia.XYWHRect(W * 0.15, H * 0.23, W * 0.13, H * 0.3),
      W * 0.065,
      W * 0.065,
    ),
  );
  p.addRRect(
    Skia.RRectXY(
      Skia.XYWHRect(W * 0.72, H * 0.23, W * 0.13, H * 0.3),
      W * 0.065,
      W * 0.065,
    ),
  );
  // Legs
  p.addRRect(
    Skia.RRectXY(
      Skia.XYWHRect(W * 0.33, H * 0.52, W * 0.15, H * 0.45),
      W * 0.075,
      W * 0.075,
    ),
  );
  p.addRRect(
    Skia.RRectXY(
      Skia.XYWHRect(W * 0.52, H * 0.52, W * 0.15, H * 0.45),
      W * 0.075,
      W * 0.075,
    ),
  );
  return p;
}

/** Precomputed particle seeds so positions are stable across renders. */
function buildParticleSeeds(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    x: 0.18 + Math.random() * 0.64,
    y: 0.25 + Math.random() * 0.7,
    r: 1.5 + Math.random() * 3.5,
    speed: 0.4 + Math.random() * 0.9,
    offset: Math.random() * Math.PI * 2,
  }));
}

const SEEDS = buildParticleSeeds(40);

/** Stable jagged polylines (normalized 0–1) for the dry "cracked" empty state. */
function buildCrackSeeds(count: number) {
  return Array.from({ length: count }, () => {
    const pts: { x: number; y: number }[] = [];
    let x = 0.2 + Math.random() * 0.6;
    let y = 0.1 + Math.random() * 0.25;
    pts.push({ x, y });
    const segs = 3 + Math.floor(Math.random() * 3);
    for (let s = 0; s < segs; s++) {
      x += (Math.random() - 0.5) * 0.2;
      y += 0.1 + Math.random() * 0.16;
      pts.push({ x, y });
    }
    return pts;
  });
}

const CRACK_SEEDS = buildCrackSeeds(7);

/** Scales the normalized crack seeds into a single strokable Skia path. */
function buildCracksPath(W: number, H: number): SkPath {
  const p = Skia.Path.Make();
  for (const crack of CRACK_SEEDS) {
    p.moveTo(crack[0].x * W, crack[0].y * H);
    for (let i = 1; i < crack.length; i++) {
      p.lineTo(crack[i].x * W, crack[i].y * H);
    }
  }
  return p;
}

export default function Avatar({
  fill,
  pollution,
  badDrinkCount,
  tint = colors.secondary,
  size = 230,
}: AvatarProps) {
  const W = size;
  const H = Math.round(size * RATIO);

  const silhouette = useMemo(() => buildSilhouette(W, H), [W, H]);
  const cracks = useMemo(() => buildCracksPath(W, H), [W, H]);

  // Body vertical bounds the water travels between.
  const topY = H * 0.02;
  const bottomY = H * 0.97;

  // Animated fill (smoothly transitions when the user drinks).
  const fillSV = useSharedValue(fill);
  useEffect(() => {
    fillSV.value = withTiming(Math.max(0, Math.min(1.15, fill)), {
      duration: 850,
      easing: Easing.out(Easing.cubic),
    });
  }, [fill, fillSV]);

  // Continuous phase for waves + particle drift.
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 2800, easing: Easing.linear }),
      -1,
      false,
    );
  }, [phase]);

  const waterTop = useDerivedValue(() => {
    "worklet";
    return bottomY - fillSV.value * (bottomY - topY);
  }, [bottomY, topY]);

  // Wavy water surface path.
  const waterPath = useDerivedValue(() => {
    "worklet";
    const path = Skia.Path.Make();
    const top = waterTop.value;
    const amp = 6;
    const wl = W / 1.4;
    path.moveTo(0, top);
    for (let x = 0; x <= W; x += 8) {
      const y = top + amp * Math.sin((x / wl) * Math.PI * 2 + phase.value);
      path.lineTo(x, y);
    }
    path.lineTo(W, H);
    path.lineTo(0, H);
    path.close();
    return path;
  }, [W, H]);

  // Drifting pollution particles below the water surface.
  const particleDensity = Math.min(
    SEEDS.length,
    Math.round((pollution / 100) * 28 + badDrinkCount * 4),
  );
  const particlePath = useDerivedValue(() => {
    "worklet";
    const path = Skia.Path.Make();
    const top = waterTop.value;
    for (let i = 0; i < particleDensity; i++) {
      const s = SEEDS[i];
      const drift = Math.sin(phase.value * s.speed + s.offset) * 8;
      const px = s.x * W + drift;
      const py = s.y * H + Math.cos(phase.value * s.speed + s.offset) * 6;
      if (py > top + 4) {
        path.addCircle(px, py, s.r);
      }
    }
    return path;
  }, [W, H, particleDensity]);

  // Murk tint deepens with pollution.
  const murk = Math.min(0.85, pollution / 100);
  const waterBottomColor = mix(colors.primary, colors.pollution, murk);
  const waterTopColor = mix(tint, colors.pollution, murk * 0.7);

  // Edge glow opacity rises near full.
  const glowOpacity = useDerivedValue(() => {
    "worklet";
    return Math.max(0, (fillSV.value - 0.7) / 0.3) * 0.9;
  }, []);

  // Dry "cracked" lines: strongest when empty, gone by ~30% fill.
  const crackOpacity = useDerivedValue(() => {
    "worklet";
    return Math.max(0, Math.min(1, (0.3 - fillSV.value) / 0.3)) * 0.6;
  }, []);

  return (
    <View style={{ width: W, height: H }}>
      <Canvas style={{ width: W, height: H }}>
        {/* Empty-body base (pale, slightly translucent). */}
        <Path path={silhouette} color={colors.surfaceAlt} opacity={0.55} />

        {/* Dry cracked lines for the empty state — covered by rising water. */}
        <Group clip={silhouette} opacity={crackOpacity}>
          <Path
            path={cracks}
            color={colors.background}
            style="stroke"
            strokeWidth={1.5}
            strokeJoin="round"
            strokeCap="round"
          />
        </Group>

        {/* Water, clipped to the body silhouette. */}
        <Group clip={silhouette}>
          <Path path={waterPath}>
            <LinearGradient
              start={vec(0, topY)}
              end={vec(0, bottomY)}
              colors={[waterTopColor, waterBottomColor]}
            />
          </Path>
          {/* Pollution particles. */}
          <Path path={particlePath} color={colors.pollutionParticle} opacity={0.85} />
        </Group>

        {/* Outline. */}
        <Path
          path={silhouette}
          color={colors.accent}
          style="stroke"
          strokeWidth={2}
          opacity={0.5}
        />

        {/* Goal glow near full. */}
        <Group opacity={glowOpacity}>
          <Path
            path={silhouette}
            color={colors.accent}
            style="stroke"
            strokeWidth={5}
          >
            <Blur blur={8} />
          </Path>
        </Group>
      </Canvas>
    </View>
  );
}

/** Linear-mix two hex colors by t (0–1). Runs on JS thread (render time). */
function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}
