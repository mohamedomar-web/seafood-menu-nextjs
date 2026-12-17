import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { COLORS } from "@/constants/theme";

interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  activeColor?: string;
}

export function ToggleSwitch({
  value,
  onValueChange,
  activeColor = COLORS.emerald,
}: ToggleSwitchProps) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={[
        styles.track,
        {
          backgroundColor: value ? activeColor : "#cbd5e1",
          justifyContent: value ? "flex-start" : "flex-end",
        },
      ]}
    >
      <View style={styles.thumb} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 46,
    height: 26,
    borderRadius: 13,
    paddingHorizontal: 3,
    flexDirection: "row",
    alignItems: "center",
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
});
