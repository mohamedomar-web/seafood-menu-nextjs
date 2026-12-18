import { I18nManager, Platform } from "react-native";

export const COLORS = {
  navy: "#0b1528",
  navyLight: "#16243d",
  primary: "#ea580c",
  primaryDark: "#c2410c",
  primaryLight: "#fff7ed",
  amber: "#f59e0b",
  amberLight: "#fffbeb",
  emerald: "#059669",
  emeraldLight: "#ecfdf5",
  danger: "#dc2626",
  dangerLight: "#fef2f2",
  bg: "#f8fafc",
  card: "#ffffff",
  border: "#e2e8f0",
  text: "#0f172a",
  textMuted: "#64748b",
} as const;

export const FONTS = {
  regular: "Cairo_400Regular",
  semiBold: "Cairo_600SemiBold",
  bold: "Cairo_700Bold",
  black: "Cairo_900Black",
} as const;

export const isEffectiveRTL = (): boolean =>
  Platform.OS === "web" ? true : I18nManager.isRTL;

export const isRTL = isEffectiveRTL;

export const rtlRow = (): "row" | "row-reverse" =>
  isEffectiveRTL() ? "row" : "row-reverse";

export const rtlAlignStart = (): "flex-start" | "flex-end" =>
  isEffectiveRTL() ? "flex-start" : "flex-end";

export const rtlTextAlign = (): "left" | "right" =>
  Platform.OS === "web"
    ? "right"
    : I18nManager.isRTL
      ? "left"
      : "right";

export const RTL_TEXT_ALIGN: "left" | "right" = rtlTextAlign();

export const rtlInputStyle = {
  textAlign: RTL_TEXT_ALIGN,
  writingDirection: "rtl" as const,
};
