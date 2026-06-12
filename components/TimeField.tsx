/**
 * TimeField — a tappable time selector backed by the native datetime picker.
 *
 * Emits/consumes "HH:MM" strings so it drops straight into the existing
 * profile state. Handles the platform split: Android shows the system clock
 * dialog on tap; iOS presents an inline dark spinner in a bottom sheet with a
 * Done button (the iOS picker updates live as the wheel turns).
 */

import React, { useState } from "react";
import { Modal, Platform, Pressable, Text } from "react-native";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { colors, fonts, fontSizes, radius, spacing } from "@/constants/theme";

/** "HH:MM" → a Date today at that time (falls back to 07:00 on bad input). */
function parse(value: string): Date {
  const [h, m] = value.split(":").map((n) => parseInt(n, 10));
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 7, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

/** Date → "HH:MM" (24h, zero-padded). */
function format(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

/** Friendly 12-hour label for display, e.g. "7:00 AM". */
function pretty(value: string): string {
  const d = parse(value);
  const ampm = d.getHours() >= 12 ? "PM" : "AM";
  const h12 = d.getHours() % 12 || 12;
  return `${h12}:${String(d.getMinutes()).padStart(2, "0")} ${ampm}`;
}

interface TimeFieldProps {
  value: string; // "HH:MM"
  onChange: (next: string) => void;
}

export default function TimeField({ value, onChange }: TimeFieldProps) {
  const [show, setShow] = useState(false);

  const handleChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === "android") {
      // Android fires once per interaction; "dismissed" leaves the value alone.
      setShow(false);
      if (event.type === "set" && date) onChange(format(date));
      return;
    }
    // iOS spinner reports every change; commit live, close via Done.
    if (date) onChange(format(date));
  };

  return (
    <>
      <Pressable
        onPress={() => setShow(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "rgba(3, 4, 94, 0.5)",
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: "rgba(144, 224, 239, 0.2)",
          paddingHorizontal: 14,
          paddingVertical: 13,
        }}
      >
        <Text
          style={{ fontFamily: fonts.semibold, fontSize: fontSizes.body, color: colors.text }}
        >
          {pretty(value)}
        </Text>
        <Text style={{ fontSize: 14 }}>🕑</Text>
      </Pressable>

      {Platform.OS === "android" && show && (
        <DateTimePicker
          value={parse(value)}
          mode="time"
          is24Hour={false}
          onChange={handleChange}
        />
      )}

      {Platform.OS === "ios" && (
        <Modal visible={show} transparent animationType="fade">
          <Pressable
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: "rgba(0, 0, 0, 0.5)",
            }}
            onPress={() => setShow(false)}
          >
            {/* Stop taps inside the sheet from dismissing it. */}
            <Pressable
              onPress={() => {}}
              style={{
                backgroundColor: colors.surface,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                paddingTop: spacing.md,
                paddingBottom: spacing.xl,
                paddingHorizontal: spacing.lg,
                borderWidth: 1,
                borderColor: "rgba(144, 224, 239, 0.18)",
              }}
            >
              <DateTimePicker
                value={parse(value)}
                mode="time"
                display="spinner"
                onChange={handleChange}
                themeVariant="dark"
                textColor={colors.text}
              />
              <Pressable
                onPress={() => setShow(false)}
                style={{
                  marginTop: spacing.sm,
                  paddingVertical: 14,
                  borderRadius: radius.lg,
                  alignItems: "center",
                  backgroundColor: colors.primary,
                  borderWidth: 1,
                  borderColor: colors.secondary,
                }}
              >
                <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.white }}>
                  Done
                </Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}
