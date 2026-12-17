import React, { useEffect, useRef } from "react";
import { Animated, Platform, StyleSheet, View } from "react-native";
import { COLORS, rtlRow } from "@/constants/theme";

const USE_NATIVE = Platform.OS !== "web";

export function MenuSkeleton() {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.95,
          duration: 650,
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: USE_NATIVE,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.wrap, { opacity }]}>
      <View style={styles.hero} />
      <View style={styles.search} />
      {[0, 1, 2, 3].map((idx) => (
        <View key={idx} style={[styles.card, { flexDirection: rtlRow() }]}>
          <View style={styles.thumb} />
          <View style={styles.lines}>
            <View style={[styles.line, { width: "65%", height: 15 }]} />
            <View style={[styles.line, { width: "90%", height: 11 }]} />
            <View style={[styles.line, { width: "40%", height: 16 }]} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: 14,
  },
  hero: {
    height: 170,
    borderRadius: 20,
    backgroundColor: "#e2e8f0",
    marginBottom: 14,
  },
  search: {
    height: 44,
    borderRadius: 14,
    backgroundColor: "#e2e8f0",
    marginBottom: 14,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    gap: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  thumb: {
    width: 94,
    height: 94,
    borderRadius: 12,
    backgroundColor: "#e2e8f0",
  },
  lines: {
    flex: 1,
    gap: 8,
    alignItems: "flex-start",
  },
  line: {
    borderRadius: 6,
    backgroundColor: "#e2e8f0",
  },
});
