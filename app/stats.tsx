/**
 * Stats — the analytics screen. Four panels driven by the daily-stats rollup
 * and lifetime drink logs:
 *   1. Water intake (last 14 days, bars vs. goal line)
 *   2. Purity trend (Skia sparkline over the same window)
 *   3. Bad / neutral drink frequency (horizontal bars)
 *   4. Goal heatmap (calendar grid of hit / missed days)
 *
 * Charts are built from the existing View/Skia design language rather than a
 * third-party chart kit so they stay perfectly on-brand and dependency-light.
 */

import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Canvas,
  Path,
  Skia,
  LinearGradient,
  vec,
} from "@shopify/react-native-skia";
import WaveBackground from "@/components/WaveBackground";
import GlassCard from "@/components/GlassCard";
import {
  getBadDrinkFrequency,
  getRecentDailyStats,
  type BadDrinkFrequency,
  type DailyStat,
} from "@/db/database";
import { DRINKS_BY_ID } from "@/constants/drinks";
import { colors, fonts, fontSizes, radius, spacing } from "@/constants/theme";

const WINDOW_DAYS = 14;
const HEATMAP_DAYS = 35; // 5 weeks

export default function StatsScreen() {
  const [stats, setStats] = useState<DailyStat[]>([]);
  const [frequency, setFrequency] = useState<BadDrinkFrequency[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [recent, freq] = await Promise.all([
          getRecentDailyStats(HEATMAP_DAYS),
          getBadDrinkFrequency(),
        ]);
        if (!active) return;
        // DB returns most-recent-first; charts read oldest→newest.
        setStats(recent.slice().reverse());
        setFrequency(freq);
        setLoaded(true);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const hasData = stats.length > 0;

  return (
    <View style={{ flex: 1 }}>
      <WaveBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
        >
          <Header />

          {loaded && !hasData ? (
            <EmptyState />
          ) : (
            <>
              <Section title="Water intake" subtitle="Last 14 days vs. goal">
                <WaterBars stats={stats.slice(-WINDOW_DAYS)} />
              </Section>

              <Section title="Purity trend" subtitle="How clean your water stayed">
                <PuritySparkline stats={stats.slice(-WINDOW_DAYS)} />
              </Section>

              <Section
                title="Drink frequency"
                subtitle="Where your pollution comes from"
              >
                <FrequencyBars frequency={frequency} />
              </Section>

              <Section title="Goal heatmap" subtitle="Last 5 weeks">
                <Heatmap stats={stats} />
              </Section>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Chrome
// ---------------------------------------------------------------------------

function Header() {
  return (
    <View style={{ marginBottom: spacing.lg }}>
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
        Your Stats
      </Text>
    </View>
  );
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <GlassCard style={{ marginBottom: spacing.md }} padding={18}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.text }}>
        {title}
      </Text>
      <Text
        style={{
          fontFamily: fonts.regular,
          fontSize: 12,
          color: colors.muted,
          marginTop: 2,
          marginBottom: spacing.md,
        }}
      >
        {subtitle}
      </Text>
      {children}
    </GlassCard>
  );
}

function EmptyState() {
  return (
    <GlassCard padding={28}>
      <Text style={{ fontSize: 40, marginBottom: spacing.sm }}>📊</Text>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.text }}>
        No data yet
      </Text>
      <Text
        style={{
          fontFamily: fonts.regular,
          fontSize: 14,
          color: colors.muted,
          marginTop: spacing.xs,
        }}
      >
        Log a few drinks and your trends will appear here.
      </Text>
    </GlassCard>
  );
}

// ---------------------------------------------------------------------------
// 1. Water intake bars
// ---------------------------------------------------------------------------

function WaterBars({ stats }: { stats: DailyStat[] }) {
  const maxMl = Math.max(
    ...stats.map((s) => Math.max(s.total_ml, s.goal_ml)),
    1,
  );
  const chartHeight = 120;

  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          height: chartHeight,
          gap: 4,
        }}
      >
        {stats.map((s) => {
          const h = Math.max(2, (s.total_ml / maxMl) * chartHeight);
          const goalY = (s.goal_ml / maxMl) * chartHeight;
          const hit = s.goal_hit === 1;
          return (
            <View
              key={s.day_key}
              style={{ flex: 1, height: chartHeight, justifyContent: "flex-end" }}
            >
              {/* goal marker */}
              <View
                style={{
                  position: "absolute",
                  bottom: goalY,
                  left: 0,
                  right: 0,
                  height: 1,
                  backgroundColor: "rgba(144, 224, 239, 0.25)",
                }}
              />
              <View
                style={{
                  height: h,
                  borderRadius: 4,
                  backgroundColor: hit ? colors.secondary : colors.primary,
                  opacity: hit ? 1 : 0.55,
                }}
              />
            </View>
          );
        })}
      </View>
      <AxisLabels stats={stats} />
    </View>
  );
}

function AxisLabels({ stats }: { stats: DailyStat[] }) {
  return (
    <View style={{ flexDirection: "row", marginTop: 6, gap: 4 }}>
      {stats.map((s, i) => (
        <View key={s.day_key} style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 9, color: colors.muted }}>
            {i % 2 === 0 ? dayLabel(s.day_key) : ""}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** "DD" day-of-month label from a "YYYY-MM-DD" key. */
function dayLabel(key: string): string {
  return key.slice(8, 10);
}

// ---------------------------------------------------------------------------
// 2. Purity sparkline (Skia)
// ---------------------------------------------------------------------------

function PuritySparkline({ stats }: { stats: DailyStat[] }) {
  const width = 300;
  const height = 90;
  const pad = 6;

  if (stats.length < 2) {
    return (
      <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>
        Not enough days yet to chart purity.
      </Text>
    );
  }

  const values = stats.map((s) => s.purity_score);
  const n = values.length;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const x = (i: number) => pad + (i / (n - 1)) * innerW;
  const y = (v: number) => pad + (1 - v / 100) * innerH;

  const line = Skia.Path.Make();
  line.moveTo(x(0), y(values[0]));
  for (let i = 1; i < n; i++) line.lineTo(x(i), y(values[i]));

  // Closed area under the line for the gradient fill.
  const area = line.copy();
  area.lineTo(x(n - 1), height - pad);
  area.lineTo(x(0), height - pad);
  area.close();

  const latest = values[n - 1];

  return (
    <View>
      <Canvas style={{ width: "100%", height }}>
        <Path path={area} style="fill">
          <LinearGradient
            start={vec(0, pad)}
            end={vec(0, height)}
            colors={["rgba(0, 180, 216, 0.45)", "rgba(0, 180, 216, 0.02)"]}
          />
        </Path>
        <Path
          path={line}
          style="stroke"
          strokeWidth={2.5}
          strokeJoin="round"
          strokeCap="round"
          color={colors.accent}
        />
      </Canvas>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 4,
        }}
      >
        <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>
          {dayLabel(stats[0].day_key)} → {dayLabel(stats[n - 1].day_key)}
        </Text>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.accent }}>
          {latest}% today
        </Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 3. Drink frequency bars
// ---------------------------------------------------------------------------

function FrequencyBars({ frequency }: { frequency: BadDrinkFrequency[] }) {
  if (frequency.length === 0) {
    return (
      <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.muted }}>
        No coffee, juice or bad drinks logged. Stay pure! 🌿
      </Text>
    );
  }

  const max = Math.max(...frequency.map((f) => f.count), 1);

  return (
    <View style={{ gap: spacing.sm }}>
      {frequency.map((f) => {
        const drink = DRINKS_BY_ID[f.drink_id];
        const bad = drink?.category === "bad";
        return (
          <View
            key={f.drink_id}
            style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
          >
            <Text style={{ fontSize: 16, width: 22 }}>{drink?.emoji ?? "🥤"}</Text>
            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  marginBottom: 3,
                }}
              >
                <Text
                  style={{ fontFamily: fonts.medium, fontSize: 12, color: colors.text }}
                  numberOfLines={1}
                >
                  {drink?.label ?? f.drink_id}
                </Text>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.muted }}>
                  {f.count}
                </Text>
              </View>
              <View
                style={{
                  height: 8,
                  borderRadius: radius.pill,
                  backgroundColor: colors.pollution,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: `${(f.count / max) * 100}%`,
                    height: "100%",
                    borderRadius: radius.pill,
                    backgroundColor: bad ? colors.danger : "#E8B84A",
                  }}
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 4. Goal heatmap
// ---------------------------------------------------------------------------

function Heatmap({ stats }: { stats: DailyStat[] }) {
  // Index by day_key, then render a fixed 5-week grid ending today so missing
  // days show as blank cells.
  const byKey = new Map(stats.map((s) => [s.day_key, s]));
  const cells: { key: string; stat?: DailyStat }[] = [];
  const today = new Date();
  for (let i = HEATMAP_DAYS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = isoKey(d);
    cells.push({ key, stat: byKey.get(key) });
  }

  return (
    <View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
        {cells.map((c) => (
          <View
            key={c.key}
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              backgroundColor: cellColor(c.stat),
              borderWidth: 1,
              borderColor: "rgba(144, 224, 239, 0.08)",
            }}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          marginTop: spacing.md,
        }}
      >
        <LegendDot color={colors.secondary} label="Goal hit" />
        <LegendDot color="rgba(255, 92, 122, 0.35)" label="Missed" />
        <LegendDot color={colors.pollution} label="No data" />
      </View>
    </View>
  );
}

function cellColor(stat?: DailyStat): string {
  if (!stat) return colors.pollution;
  if (stat.goal_hit === 1) {
    // Brighter for higher-purity hits.
    return stat.purity_score >= 80 ? colors.secondary : colors.primary;
  }
  return "rgba(255, 92, 122, 0.30)";
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.muted }}>
        {label}
      </Text>
    </View>
  );
}

/** Local "YYYY-MM-DD" (mirrors utils/calculations.dayKey for a given Date). */
function isoKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
