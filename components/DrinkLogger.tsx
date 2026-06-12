/**
 * DrinkLogger — good/bad drink selector with size + custom-ml entry.
 *
 * Tap a tab, tap a drink to select it, then pick a preset size or type a
 * custom amount and confirm. Calls `onLog(drinkId, amountMl)` — the parent
 * decides what to do (persist, react, navigate).
 */

import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import * as Haptics from "expo-haptics";
import {
  GOOD_DRINKS,
  BAD_DRINKS,
  type Drink,
  type DrinkCategory,
} from "@/constants/drinks";
import { formatVolumeShort, toMl, type Units } from "@/utils/units";
import { colors, fonts, radius, spacing } from "@/constants/theme";

interface DrinkLoggerProps {
  onLog: (drinkId: string, amountMl: number) => void;
  units?: Units;
}

type Tab = "good" | "bad";

function categoryAccent(category: DrinkCategory): string {
  if (category === "good") return colors.secondary;
  if (category === "neutral") return "#E8B84A";
  return colors.danger;
}

export default function DrinkLogger({ onLog, units = "ml" }: DrinkLoggerProps) {
  const [tab, setTab] = useState<Tab>("good");
  const [selected, setSelected] = useState<Drink | null>(null);
  const [custom, setCustom] = useState("");

  const drinks = tab === "good" ? GOOD_DRINKS : BAD_DRINKS;

  const selectDrink = (drink: Drink) => {
    Haptics.selectionAsync();
    setSelected(drink);
    setCustom("");
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    setSelected(null);
    setCustom("");
  };

  const log = (amountMl: number) => {
    if (!selected || amountMl <= 0) return;
    Haptics.impactAsync(
      selected.category === "good"
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Heavy,
    );
    onLog(selected.id, amountMl);
    setSelected(null);
    setCustom("");
  };

  const customAmount = parseFloat(custom);
  const customMl = customAmount > 0 ? toMl(customAmount, units) : 0;

  return (
    <View>
      {/* Tabs */}
      <View
        style={{
          flexDirection: "row",
          backgroundColor: colors.surface,
          borderRadius: radius.pill,
          padding: 4,
          marginBottom: spacing.md,
        }}
      >
        <TabButton label="Good" active={tab === "good"} onPress={() => switchTab("good")} />
        <TabButton label="Bad" active={tab === "bad"} onPress={() => switchTab("bad")} />
      </View>

      {/* Drink grid */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {drinks.map((drink) => {
          const isSel = selected?.id === drink.id;
          const accent = categoryAccent(drink.category);
          return (
            <Pressable
              key={drink.id}
              onPress={() => selectDrink(drink)}
              style={{
                width: "31%",
                aspectRatio: 1,
                borderRadius: radius.md,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isSel ? "rgba(0,180,216,0.12)" : colors.surface,
                borderWidth: 1.5,
                borderColor: isSel ? accent : "rgba(144,224,239,0.12)",
              }}
            >
              <Text style={{ fontSize: 30 }}>{drink.emoji}</Text>
              <Text
                style={{
                  fontFamily: fonts.medium,
                  fontSize: 11,
                  color: colors.text,
                  textAlign: "center",
                  marginTop: 4,
                  paddingHorizontal: 4,
                }}
                numberOfLines={2}
              >
                {drink.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Size + custom entry for the selected drink */}
      {selected && (
        <View style={{ marginTop: spacing.lg }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: spacing.sm,
            }}
          >
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.text }}>
              {selected.emoji} {selected.label}
            </Text>
            {selected.pollutionPercent > 0 && (
              <Text
                style={{
                  fontFamily: fonts.medium,
                  fontSize: 12,
                  color: categoryAccent(selected.category),
                }}
              >
                +{selected.pollutionPercent}% pollution
              </Text>
            )}
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {selected.sizes.map((ml) => (
              <Pressable
                key={ml}
                onPress={() => log(ml)}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: radius.pill,
                  backgroundColor: colors.primary,
                  borderWidth: 1,
                  borderColor: colors.secondary,
                }}
              >
                <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.white }}>
                  {formatVolumeShort(ml, units)}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Custom amount */}
          <View style={{ flexDirection: "row", gap: 8, marginTop: spacing.md }}>
            <TextInput
              value={custom}
              onChangeText={setCustom}
              placeholder={units === "oz" ? "Custom oz" : "Custom ml"}
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              style={{
                flex: 1,
                backgroundColor: "rgba(3,4,94,0.5)",
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: "rgba(144,224,239,0.2)",
                paddingHorizontal: 14,
                paddingVertical: 10,
                color: colors.text,
                fontFamily: fonts.medium,
                fontSize: 15,
              }}
            />
            <Pressable
              onPress={() => log(customMl)}
              disabled={!(customMl > 0)}
              style={{
                paddingHorizontal: 20,
                justifyContent: "center",
                borderRadius: radius.md,
                backgroundColor: customMl > 0 ? colors.secondary : colors.surface,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: 14,
                  color: customMl > 0 ? colors.background : colors.muted,
                }}
              >
                Log
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

function TabButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        paddingVertical: 10,
        borderRadius: radius.pill,
        alignItems: "center",
        backgroundColor: active ? colors.primary : "transparent",
      }}
    >
      <Text
        style={{
          fontFamily: fonts.semibold,
          fontSize: 14,
          color: active ? colors.white : colors.muted,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
