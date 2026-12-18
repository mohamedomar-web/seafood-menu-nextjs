import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CachedImage } from "@/components/CachedImage";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { API_BASE_URL } from "@/services/api";
import type { MenuItem } from "@/types";
import { parseNumericPrice, resolveRemoteImageUrl } from "@/utils/arabic";

interface HeroDealCardProps {
  deal: MenuItem;
  phone1: string;
  onPress: (item: MenuItem) => void;
  onWhatsApp: (item: MenuItem) => void;
}

export function HeroDealCard({
  deal,
  onPress,
  onWhatsApp,
}: HeroDealCardProps) {
  const imageUrl = resolveRemoteImageUrl(deal.image, API_BASE_URL);
  const priceNum = parseNumericPrice(deal.price);
  const oldNum = parseNumericPrice(deal.oldPrice);
  const savings =
    priceNum !== null && oldNum !== null && oldNum > priceNum
      ? oldNum - priceNum
      : 0;

  return (
    <Pressable onPress={() => onPress(deal)} style={styles.wrap}>
      <LinearGradient
        colors={["#0b1528", "#16243d", "#1e293b"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={[styles.topRow, { flexDirection: rtlRow() }]}>
          <View style={[styles.pill, { flexDirection: rtlRow() }]}>
            <Ionicons name="flame" size={13} color="#fbbf24" />
            <Text style={styles.pillText}>عرض اليوم المميز</Text>
          </View>
          {savings > 0 && (
            <View style={styles.saveBadge}>
              <Text style={styles.saveText}>وفر {savings} ج.م</Text>
            </View>
          )}
        </View>

        <View style={[styles.bodyRow, { flexDirection: rtlRow() }]}>
          <CachedImage
            uri={imageUrl}
            style={styles.image}
            contentFit="cover"
          />
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={2}>
              {deal.title}
            </Text>
            {Boolean(deal.desc) && (
              <Text style={styles.desc} numberOfLines={2}>
                {deal.desc}
              </Text>
            )}
            <View style={[styles.priceRow, { flexDirection: rtlRow() }]}>
              <Text style={styles.price}>{deal.price}</Text>
              <Text style={styles.unit}>{deal.unit || "ج.م / كيلو"}</Text>
            </View>
            {Boolean(deal.oldPrice) && (
              <Text style={styles.oldPrice}>بدلاً من {deal.oldPrice} ج.م</Text>
            )}
          </View>
        </View>

        <View style={[styles.actions, { flexDirection: rtlRow() }]}>
          <Pressable
            onPress={() => onWhatsApp(deal)}
            style={[styles.waBtn, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="logo-whatsapp" size={16} color="#ffffff" />
            <Text style={styles.waBtnText}>اطلب العرض واتساب</Text>
          </Pressable>
          <Pressable onPress={() => onPress(deal)} style={styles.detailBtn}>
            <Text style={styles.detailBtnText}>تفاصيل وإضافة</Text>
          </Pressable>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 14,
  },
  card: {
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
  },
  topRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  pill: {
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(245, 158, 11, 0.16)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pillText: {
    color: "#fcd34d",
    fontSize: 11,
    fontFamily: FONTS.bold,
  },
  saveBadge: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  saveText: {
    color: "#ffffff",
    fontSize: 11,
    fontFamily: FONTS.black,
  },
  bodyRow: {
    gap: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  image: {
    width: 82,
    height: 82,
    borderRadius: 14,
    backgroundColor: "#1e293b",
  },
  info: {
    flex: 1,
    alignItems: "flex-start",
  },
  title: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: FONTS.black,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    marginBottom: 3,
    width: "100%",
  },
  desc: {
    color: "#cbd5e1",
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    marginBottom: 6,
    width: "100%",
  },
  priceRow: {
    alignItems: "baseline",
    gap: 5,
  },
  price: {
    color: "#fb923c",
    fontSize: 20,
    fontFamily: FONTS.black,
  },
  unit: {
    color: "#cbd5e1",
    fontSize: 11,
    fontFamily: FONTS.semiBold,
  },
  oldPrice: {
    color: "#94a3b8",
    fontSize: 11.5,
    textDecorationLine: "line-through",
    fontFamily: FONTS.regular,
    marginTop: 1,
  },
  actions: {
    gap: 8,
  },
  waBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.emerald,
    paddingVertical: 10,
    borderRadius: 12,
  },
  waBtnText: {
    color: "#ffffff",
    fontSize: 12.5,
    fontFamily: FONTS.bold,
  },
  detailBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  detailBtnText: {
    color: "#f8fafc",
    fontSize: 12,
    fontFamily: FONTS.bold,
  },
});
