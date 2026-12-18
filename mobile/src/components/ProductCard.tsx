import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CachedImage } from "@/components/CachedImage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { COLORS, FONTS, rtlAlignStart, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useFavorites } from "@/context/FavoritesContext";
import { useToast } from "@/context/ToastContext";
import { API_BASE_URL } from "@/services/api";
import type { MenuItem } from "@/types";
import { resolveRemoteImageUrl } from "@/utils/arabic";

interface ProductCardProps {
  item: MenuItem;
  cartQuantity?: number;
  highlightAsPromo?: boolean;
  onPress: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
  onQuickDecrement?: (item: MenuItem) => void;
}

export const ProductCard = React.memo(function ProductCard({
  item,
  cartQuantity = 0,
  highlightAsPromo = false,
  onPress,
  onQuickAdd,
  onQuickDecrement,
}: ProductCardProps) {
  const isOffer = Boolean(item.oldPrice) || highlightAsPromo;
  const imageUrl = resolveRemoteImageUrl(item.image, API_BASE_URL);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const fav = isFavorite(item.id);

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.card,
        isOffer && styles.offerCard,
        cartQuantity > 0 && styles.inCartCard,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.row, { flexDirection: rtlRow() }]}>
        <View style={styles.imageWrap}>
          <CachedImage
            uri={imageUrl}
            style={styles.image}
            contentFit="cover"
          />
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {}
              );
              const added = toggleFavorite(item.id);
              showToast(
                added ? "تمت الإضافة للمفضلة" : "تمت الإزالة من المفضلة"
              );
            }}
            hitSlop={8}
            style={styles.favBtn}
          >
            <Ionicons
              name={fav ? "heart" : "heart-outline"}
              size={16}
              color={fav ? COLORS.danger : "#64748b"}
            />
          </Pressable>
        </View>

        <View style={styles.content}>
          <View style={[styles.topInfo, { alignItems: rtlAlignStart() }]}>
            {Boolean(item.badge) && (
              <View
                style={[
                  styles.badge,
                  isOffer ? styles.badgeOffer : styles.badgeNormal,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    isOffer ? styles.badgeTextOffer : styles.badgeTextNormal,
                  ]}
                  numberOfLines={1}
                >
                  {item.badge}
                </Text>
              </View>
            )}

            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>

            {Boolean(item.desc) && (
              <Text style={styles.desc} numberOfLines={2}>
                {item.desc}
              </Text>
            )}
          </View>

          <View style={[styles.footer, { flexDirection: rtlRow() }]}>
            <View style={[styles.priceCol, { alignItems: rtlAlignStart() }]}>
              <View style={[styles.priceRow, { flexDirection: rtlRow() }]}>
                <Text style={styles.price}>{item.price}</Text>
                <Text style={styles.unit}> {item.unit || "ج.م / كيلو"}</Text>
              </View>
              {Boolean(item.oldPrice) && (
                <Text style={styles.oldPrice}>{item.oldPrice} ج.م</Text>
              )}
            </View>

            {cartQuantity > 0 && onQuickDecrement ? (
              <View style={[styles.stepper, { flexDirection: rtlRow() }]}>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation?.();
                    Haptics.impactAsync(
                      Haptics.ImpactFeedbackStyle.Light
                    ).catch(() => {});
                    onQuickAdd(item);
                  }}
                  hitSlop={6}
                  style={styles.stepBtn}
                >
                  <Ionicons name="add" size={16} color="#ffffff" />
                </Pressable>
                <Text style={styles.stepQty}>{cartQuantity}</Text>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation?.();
                    Haptics.impactAsync(
                      Haptics.ImpactFeedbackStyle.Light
                    ).catch(() => {});
                    onQuickDecrement(item);
                  }}
                  hitSlop={6}
                  style={styles.stepBtn}
                >
                  <Ionicons name="remove" size={16} color="#ffffff" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation?.();
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                    () => {}
                  );
                  onQuickAdd(item);
                }}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.addBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name="add" size={20} color="#ffffff" />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 10,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  offerCard: {
    borderColor: "#fbbf24",
    borderWidth: 1.5,
  },
  inCartCard: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: "#fffaf5",
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  row: {
    flex: 1,
    gap: 12,
    alignItems: "stretch",
  },
  imageWrap: {
    width: 94,
    height: 94,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#f1f5f9",
    alignSelf: "center",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  content: {
    flex: 1,
    minWidth: 0,
    justifyContent: "space-between",
  },
  topInfo: {
    width: "100%",
    alignItems: "flex-start",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  favBtn: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 3,
    elevation: 2,
  },
  badgeNormal: {
    backgroundColor: COLORS.emeraldLight,
    borderWidth: 1,
    borderColor: "#a7f3d0",
  },
  badgeOffer: {
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  badgeText: {
    fontSize: 10,
    fontFamily: FONTS.bold,
  },
  badgeTextNormal: {
    color: COLORS.emerald,
  },
  badgeTextOffer: {
    color: COLORS.danger,
  },
  title: {
    fontSize: 15,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    marginBottom: 2,
    width: "100%",
  },
  desc: {
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    lineHeight: 17,
    marginBottom: 8,
    width: "100%",
  },
  footer: {
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 6,
  },
  priceCol: {
    flex: 1,
    alignItems: "flex-start",
  },
  priceRow: {
    alignItems: "baseline",
  },
  price: {
    fontSize: 17,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  unit: {
    fontSize: 10.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.textMuted,
  },
  oldPrice: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: "#94a3b8",
    textDecorationLine: "line-through",
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepper: {
    alignItems: "center",
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 8,
  },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepQty: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: FONTS.black,
    minWidth: 18,
    textAlign: "center",
  },
});
