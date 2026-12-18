import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FONTS } from "@/constants/theme";
import { useCart } from "@/context/CartContext";

export default function TabsLayout() {
  const { totalCount } = useCart();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          fontFamily: FONTS.bold,
          fontSize: 11.5,
          lineHeight: 19,
          marginTop: 2,
        },
        tabBarStyle: {
          direction: "rtl",
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 70 + Math.max(insets.bottom, 4),
          paddingTop: 8,
          paddingBottom: bottomPad,
          shadowColor: "#0f172a",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 10,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "المنيو",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "fish" : "fish-outline"}
              size={size}
              color={typeof color === "string" ? color : COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          title: "العروض",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "flame" : "flame-outline"}
              size={size}
              color={typeof color === "string" ? color : COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "السلة",
          tabBarIcon: ({ color, size, focused }) => (
            <View>
              <Ionicons
                name={focused ? "cart" : "cart-outline"}
                size={size}
                color={typeof color === "string" ? color : COLORS.textMuted}
              />
              {totalCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {totalCount > 99 ? "99+" : totalCount}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "حسابي",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "person-circle" : "person-circle-outline"}
              size={size}
              color={typeof color === "string" ? color : COLORS.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: COLORS.card,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontFamily: FONTS.black,
    lineHeight: 12,
  },
});
