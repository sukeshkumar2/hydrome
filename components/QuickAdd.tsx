/**
 * QuickAdd — a row of preset water volumes for fast logging.
 */

import React from "react";
import { Pressable, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { QUICK_ADD_ML } from "@/constants/drinks";
import { formatVolumeShort, type Units } from "@/utils/units";
import { colors, fonts, radius } from "@/constants/theme";

interface QuickAddProps {
  onAdd: (ml: number) => void;
  units?: Units;
}

export default function QuickAdd({ onAdd, units = "ml" }: QuickAddProps) {
  return (
    <View style={{ flexDirection: "row", gap: 10, justifyContent: "center" }}>
      {QUICK_ADD_ML.map((ml) => (
        <Pressable
          key={ml}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onAdd(ml);
          }}
          style={{
            flex: 1,
            paddingVertical: 12,
            borderRadius: radius.md,
            alignItems: "center",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.primary,
          }}
        >
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.text }}>
            {formatVolumeShort(ml, units)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
