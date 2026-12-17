import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONTS, rtlRow } from "@/constants/theme";
import { useCart } from "@/context/CartContext";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";

export function FloatingCartBar() {
  const { totalCount, estimatedGrandTotal } = useCart();
  const { isTablet, maxFormWidth } = useResponsiveLayout();

  if (totalCount === 0) return null;

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => router.push("/cart")}
        style={({ pressed }) => [
          styles.bar,
          isTablet && {
            maxWidth: maxFormWidth,
            width: "100%",
            alignSelf: "center",
          },
          { flexDirection: rtlRow() },
          pressed && { opacity: 0.92 },
        ]}
      >
        <View style={[styles.rightGroup, { flexDirection: rtlRow() }]}>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{totalCount}</Text>
          </View>
          <Text style={styles.label}>عرض السلة وإتمام الطلب</Text>
        </View>

        <View style={[styles.leftGroup, { flexDirection: rtlRow() }]}>
          <Text style={styles.totalText}>
            {estimatedGrandTotal.toFixed(0)} ج.م
          </Text>
          <Ionicons name="chevron-back" size={18} color="#ffffff" />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    bottom: 10,
    left: 14,
    right: 14,
    zIndex: 50,
  },
  bar: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#ea580c",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  rightGroup: {
    alignItems: "center",
    gap: 10,
  },
  countBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  countText: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: FONTS.black,
  },
  label: {
    color: "#ffffff",
    fontSize: 13.5,
    fontFamily: FONTS.black,
  },
  leftGroup: {
    alignItems: "center",
    gap: 4,
  },
  totalText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.black,
  },
});
