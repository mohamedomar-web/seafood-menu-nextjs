import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";

interface ScreenHeaderProps {
  pageName: string;
  pageIcon?: React.ComponentProps<typeof Ionicons>["name"];
  subtitle?: string;
  brandName?: string;
  showLogo?: boolean;
  leadingAction?: React.ReactNode;
  trailing?: React.ReactNode;
  maxWidth?: number;
  children?: React.ReactNode;
}

export function ScreenHeader({
  pageName,
  pageIcon,
  subtitle,
  brandName = "أسماك أبو عمار",
  showLogo = true,
  leadingAction,
  trailing,
  maxWidth,
  children,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const { maxContentWidth } = useResponsiveLayout();

  return (
    <LinearGradient
      colors={["#091224", "#142544"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 10 }]}
    >
      <View
        style={{
          maxWidth: maxWidth ?? maxContentWidth,
          width: "100%",
          alignSelf: "center",
        }}
      >
        <View style={[styles.row, { flexDirection: rtlRow() }]}>
          {leadingAction}

          {showLogo && (
            <View style={styles.logoFrame}>
              <Image
                source={require("../../assets/icon.png")}
                style={styles.logo}
                contentFit="cover"
              />
            </View>
          )}

          <View style={styles.textCol}>
            <Text style={styles.title} numberOfLines={1}>
              {brandName}
            </Text>
            <View style={[styles.pageRow, { flexDirection: rtlRow() }]}>
              {pageIcon && (
                <Ionicons name={pageIcon} size={12} color="#fb923c" />
              )}
              <Text style={styles.pageName} numberOfLines={1}>
                {pageName}
              </Text>
              {Boolean(subtitle) && (
                <Text style={styles.subtitle} numberOfLines={1}>
                  · {subtitle}
                </Text>
              )}
            </View>
          </View>

          {trailing}
        </View>

        {children}
      </View>
    </LinearGradient>
  );
}

interface HeaderPillProps {
  label: string;
  tone?: "orange" | "emerald" | "amber" | "danger" | "subtle";
  dotColor?: string;
  onPress?: () => void;
}

export function HeaderPill({
  label,
  tone = "orange",
  dotColor,
  onPress,
}: HeaderPillProps) {
  const pillStyle = [
    styles.pill,
    { flexDirection: rtlRow() },
    tone === "orange" && styles.pillOrange,
    tone === "emerald" && styles.pillEmerald,
    tone === "amber" && styles.pillAmber,
    tone === "danger" && styles.pillDanger,
    tone === "subtle" && styles.pillSubtle,
  ];
  const textStyle = [
    styles.pillText,
    tone === "orange" && styles.pillTextOrange,
    tone === "emerald" && styles.pillTextEmerald,
    tone === "amber" && styles.pillTextAmber,
    tone === "danger" && styles.pillTextDanger,
    tone === "subtle" && styles.pillTextSubtle,
  ];

  const content = (
    <>
      {Boolean(dotColor) && (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      )}
      <Text style={textStyle}>{label}</Text>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        hitSlop={6}
        style={({ pressed }) => [
          ...pillStyle,
          pressed && { opacity: 0.8 },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={pillStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(251, 146, 60, 0.22)",
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 4,
  },
  row: {
    alignItems: "center",
    gap: 10,
    minHeight: 44,
  },
  logoFrame: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "rgba(251, 146, 60, 0.55)",
    backgroundColor: "#0f1e36",
    overflow: "hidden",
  },
  logo: {
    width: "100%",
    height: "100%",
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: "#ffffff",
    fontSize: 16.5,
    lineHeight: 24,
    fontFamily: FONTS.black,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  pageRow: {
    alignItems: "center",
    gap: 5,
    marginTop: 1,
  },
  pageName: {
    color: "#fb923c",
    fontSize: 12,
    lineHeight: 18,
    fontFamily: FONTS.bold,
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 18,
    fontFamily: FONTS.regular,
    flexShrink: 1,
  },
  pill: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillOrange: {
    backgroundColor: "rgba(234, 88, 12, 0.18)",
    borderColor: "rgba(234, 88, 12, 0.42)",
  },
  pillEmerald: {
    backgroundColor: "rgba(16, 185, 129, 0.16)",
    borderColor: "rgba(52, 211, 153, 0.35)",
  },
  pillAmber: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "rgba(251, 191, 36, 0.35)",
  },
  pillDanger: {
    backgroundColor: "rgba(239, 68, 68, 0.16)",
    borderColor: "rgba(252, 165, 165, 0.35)",
  },
  pillSubtle: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  pillText: {
    fontSize: 11,
    lineHeight: 16,
    fontFamily: FONTS.bold,
  },
  pillTextOrange: {
    color: "#fb923c",
  },
  pillTextEmerald: {
    color: "#34d399",
  },
  pillTextAmber: {
    color: "#fbbf24",
  },
  pillTextDanger: {
    color: "#fca5a5",
  },
  pillTextSubtle: {
    color: "#ffffff",
  },
});
