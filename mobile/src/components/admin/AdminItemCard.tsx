import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { CachedImage } from "@/components/CachedImage";
import { Ionicons } from "@expo/vector-icons";
import { ToggleSwitch } from "@/components/ToggleSwitch";
import { ADMIN_CATEGORY_OPTIONS } from "@/constants/catalog";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { API_BASE_URL } from "@/services/api";
import type { MenuItem } from "@/types";
import { resolveRemoteImageUrl } from "@/utils/arabic";

interface AdminItemCardProps {
  item: MenuItem;
  isHero: boolean;
  onPriceChange: (price: string) => void;
  onToggleAvailable: (available: boolean) => void;
  onSetHero: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const AdminItemCard = React.memo(function AdminItemCard({
  item,
  isHero,
  onPriceChange,
  onToggleAvailable,
  onSetHero,
  onEdit,
  onDelete,
}: AdminItemCardProps) {
  const catLabel =
    ADMIN_CATEGORY_OPTIONS.find((c) => c.value === item.category)?.label ||
    item.category;

  return (
    <View style={[styles.card, !item.available && styles.cardHidden]}>
      <View style={[styles.topRow, { flexDirection: rtlRow() }]}>
        <View style={styles.thumbWrap}>
          <CachedImage
            uri={resolveRemoteImageUrl(item.image, API_BASE_URL)}
            style={styles.thumb}
            contentFit="cover"
          />
          {isHero && (
            <View style={styles.heroCorner}>
              <Ionicons name="star" size={11} color="#ffffff" />
            </View>
          )}
          {!item.available && (
            <View style={styles.hiddenOverlay}>
              <Text style={styles.hiddenOverlayText}>مخفي</Text>
            </View>
          )}
        </View>

        <View style={styles.infoCol}>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={[styles.metaRow, { flexDirection: rtlRow() }]}>
            <View style={styles.catPill}>
              <Text style={styles.catText}>{catLabel}</Text>
            </View>
            {Boolean(item.badge) && (
              <View style={styles.badgePill}>
                <Text style={styles.badgeText} numberOfLines={1}>
                  {item.badge}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.switchCol}>
          <ToggleSwitch
            value={item.available}
            onValueChange={onToggleAvailable}
          />
          <Text
            style={[
              styles.statusText,
              { color: item.available ? COLORS.emerald : COLORS.textMuted },
            ]}
          >
            {item.available ? "متاح" : "مخفي"}
          </Text>
        </View>
      </View>

      <View style={[styles.priceStrip, { flexDirection: rtlRow() }]}>
        <Text style={styles.priceLabel}>السعر:</Text>
        <TextInput
          value={item.price}
          onChangeText={onPriceChange}
          style={styles.priceInput}
          textAlign="center"
          placeholder="0"
          placeholderTextColor="#94a3b8"
        />
        <Text style={styles.unitLabel}>{item.unit || "ج.م / كيلو"}</Text>
        {Boolean(item.oldPrice) && (
          <View style={styles.oldPriceChip}>
            <Text style={styles.oldPriceText}>قديم: {item.oldPrice}</Text>
          </View>
        )}
      </View>

      <View style={[styles.actionsRow, { flexDirection: rtlRow() }]}>
        <Pressable
          onPress={onSetHero}
          style={[styles.actionPill, isHero && styles.heroPillActive]}
        >
          <Ionicons
            name={isHero ? "star" : "star-outline"}
            size={15}
            color={isHero ? "#b45309" : COLORS.textMuted}
          />
          <Text
            style={[
              styles.actionText,
              isHero && { color: "#b45309" },
            ]}
          >
            {isHero ? "عرض الهيرو" : "تعيين هيرو"}
          </Text>
        </Pressable>

        <Pressable onPress={onEdit} style={styles.actionPill}>
          <Ionicons name="create-outline" size={15} color={COLORS.navy} />
          <Text style={styles.actionText}>تعديل</Text>
        </Pressable>

        <Pressable
          onPress={onDelete}
          style={[styles.actionPill, styles.deletePill]}
        >
          <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
          <Text style={[styles.actionText, { color: COLORS.danger }]}>حذف</Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHidden: {
    opacity: 0.72,
    backgroundColor: "#f8fafc",
  },
  topRow: {
    alignItems: "center",
    gap: 10,
  },
  thumbWrap: {
    width: 62,
    height: 62,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#f1f5f9",
    position: "relative",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  heroCorner: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.amber,
    alignItems: "center",
    justifyContent: "center",
  },
  hiddenOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  hiddenOverlayText: {
    color: "#ffffff",
    fontSize: 10,
    fontFamily: FONTS.black,
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-start",
  },
  title: {
    fontSize: 14.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    width: "100%",
    marginBottom: 4,
  },
  metaRow: {
    gap: 6,
    flexWrap: "wrap",
    alignItems: "center",
  },
  catPill: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catText: {
    fontSize: 10.5,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  badgePill: {
    backgroundColor: COLORS.emeraldLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10.5,
    fontFamily: FONTS.bold,
    color: COLORS.emerald,
    maxWidth: 110,
  },
  switchCol: {
    alignItems: "center",
    gap: 2,
  },
  statusText: {
    fontSize: 10,
    fontFamily: FONTS.bold,
  },
  priceStrip: {
    marginTop: 10,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  priceLabel: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  priceInput: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    width: 84,
    flexGrow: 0,
    fontSize: 13.5,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  unitLabel: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
  },
  oldPriceChip: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  oldPriceText: {
    fontSize: 10.5,
    fontFamily: FONTS.bold,
    color: COLORS.danger,
    textDecorationLine: "line-through",
  },
  actionsRow: {
    marginTop: 10,
    gap: 8,
  },
  actionPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#f1f5f9",
    paddingVertical: 8,
    borderRadius: 10,
  },
  heroPillActive: {
    backgroundColor: COLORS.amberLight,
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  deletePill: {
    backgroundColor: COLORS.dangerLight,
    flex: 0.75,
  },
  actionText: {
    fontSize: 11.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
});
