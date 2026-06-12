/**
 * PollutionBar — purity score gauge. Shows how clean the avatar's water is
 * (100 = pristine) and tints toward danger as pollution climbs.
 */

import React from "react";
import { Text, View } from "react-native";
import { colors, fonts, radius } from "@/constants/theme";

interface PollutionBarProps {
  /** Purity 0–100 (100 = perfectly clean). */
  purity: number;
}

function purityColor(purity: number): string {
  if (purity >= 80) return colors.secondary;
  if (purity >= 50) return colors.accent;
  if (purity >= 25) return "#E8B84A";
  return colors.danger;
}

export default function PollutionBar({ purity }: PollutionBarProps) {
  const clamped = Math.max(0, Math.min(100, purity));
  const tint = purityColor(clamped);

  return (
    <View style={{ width: "100%" }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 6,
        }}
      >
        <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.muted }}>
          Purity
        </Text>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: tint }}>
          {clamped}%
        </Text>
      </View>
      <View
        style={{
          height: 10,
          borderRadius: radius.pill,
          backgroundColor: colors.pollution,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            width: `${clamped}%`,
            height: "100%",
            borderRadius: radius.pill,
            backgroundColor: tint,
          }}
        />
      </View>
    </View>
  );
}
