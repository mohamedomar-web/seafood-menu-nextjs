import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import type { CookingService } from "@/types";
import { openWhatsApp } from "@/utils/contact";

interface CookingServicesCardProps {
  services: CookingService[];
  cookingNote?: string;
  phone1: string;
}

export function CookingServicesCard({
  services,
  cookingNote,
  phone1,
}: CookingServicesCardProps) {
  const { isTablet } = useResponsiveLayout();
  const cleanNote = (cookingNote || "").replace(/^✨\s*/, "").trim();

  return (
    <LinearGradient colors={["#0f172a", "#1e293b"]} style={styles.card}>
      <View style={[styles.header, { flexDirection: rtlRow() }]}>
        <View style={styles.iconBox}>
          <Ionicons name="flame" size={22} color="#fb923c" />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>خدمات التسوية والطهي بالطلب</Text>
          <Text style={styles.subtitle}>
            بنجهزلك طلبك بأي طريقة تسوية تحبها بأعلى جودة ونظافة
          </Text>
        </View>
      </View>

      <View style={[styles.grid, { flexDirection: rtlRow() }]}>
        {services.map((srv, idx) => (
          <View
            key={srv.id ?? idx}
            style={[
              styles.serviceBox,
              isTablet && { width: "31.5%" as `${number}%` },
            ]}
          >
            <Text style={styles.serviceTitle}>{srv.title}</Text>
            <Text style={styles.servicePrice}>{srv.price}</Text>
          </View>
        ))}
      </View>

      {Boolean(cleanNote) && (
        <View style={[styles.noteBox, { flexDirection: rtlRow() }]}>
          <Ionicons name="sparkles" size={14} color="#fcd34d" />
          <Text style={styles.note}>{cleanNote}</Text>
        </View>
      )}

      <Pressable
        onPress={() =>
          openWhatsApp(
            phone1,
            "مرحباً أسماك أبو عمار، أود الاستفسار عن تفاصيل وخدمات التسوية"
          )
        }
        style={[styles.waBtn, { flexDirection: rtlRow() }]}
      >
        <Ionicons name="logo-whatsapp" size={16} color="#ffffff" />
        <Text style={styles.waBtnText}>استفسر عن التسوية عبر واتساب</Text>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    marginTop: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#334155",
  },
  header: {
    gap: 12,
    alignItems: "center",
    marginBottom: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(234, 88, 12, 0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: FONTS.black,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  subtitle: {
    color: "#cbd5e1",
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  grid: {
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  serviceBox: {
    width: "48%",
    backgroundColor: "rgba(30, 41, 59, 0.9)",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
  },
  serviceTitle: {
    color: "#e2e8f0",
    fontSize: 11.5,
    fontFamily: FONTS.semiBold,
    textAlign: "center",
    marginBottom: 3,
  },
  servicePrice: {
    color: "#fb923c",
    fontSize: 13.5,
    fontFamily: FONTS.black,
  },
  noteBox: {
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  note: {
    flex: 1,
    color: "#fcd34d",
    fontSize: 11.5,
    fontFamily: FONTS.semiBold,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  waBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.emerald,
    paddingVertical: 11,
    borderRadius: 12,
  },
  waBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
});
