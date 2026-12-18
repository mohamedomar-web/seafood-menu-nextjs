import React, { useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FloatingCartBar } from "@/components/FloatingCartBar";
import { ItemDetailModal } from "@/components/ItemDetailModal";
import { ProductCard } from "@/components/ProductCard";
import { HeaderPill, ScreenHeader } from "@/components/ScreenHeader";
import { DEFAULT_POSTER_SETTINGS } from "@/constants/catalog";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useCart } from "@/context/CartContext";
import { useStorefront } from "@/context/StorefrontContext";
import { useToast } from "@/context/ToastContext";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import type { MenuItem } from "@/types";
import { getRelevantCookingServices } from "@/utils/cooking";

export default function OffersScreen() {
  const { isTablet, gridColumns, maxContentWidth } = useResponsiveLayout();
  const { data, refreshing, refresh } = useStorefront();
  const {
    totalCount,
    getItemQuantity,
    addItem,
    incrementItemSimple,
    decrementItemSimple,
  } = useCart();
  const { showToast } = useToast();
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);

  const poster = data?.posterSettings || DEFAULT_POSTER_SETTINGS;

  const offerItems = useMemo(
    () =>
      (data?.items || []).filter(
        (it) =>
          it.available &&
          (it.category.includes("offers") || Boolean(it.oldPrice))
      ),
    [data?.items]
  );

  return (
    <View style={styles.container}>
      <ScreenHeader
        pageName="العروض"
        pageIcon="flame-outline"
        trailing={
          <HeaderPill label={`${offerItems.length} عرض`} tone="orange" />
        }
      />

      <FlatList
        key={`offers-grid-${gridColumns}`}
        numColumns={gridColumns}
        columnWrapperStyle={
          gridColumns > 1 ? { flexDirection: rtlRow(), gap: 12 } : undefined
        }
        data={offerItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          isTablet && { padding: 20 },
          totalCount > 0 && { paddingBottom: 105 },
          {
            maxWidth: maxContentWidth,
            width: "100%",
            alignSelf: "center",
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListHeaderComponent={
          offerItems.length > 0 ? (
            <View style={[styles.promoBanner, { flexDirection: rtlRow() }]}>
              <Ionicons name="pricetag" size={18} color={COLORS.primary} />
              <Text style={styles.promoText}>
                عروض يومية محدودة حسب صيد اليوم — اطلب فوراً قبل نفاد الكمية
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View
            style={
              gridColumns > 1
                ? {
                    flex: 1,
                    maxWidth: `${100 / gridColumns}%` as `${number}%`,
                  }
                : undefined
            }
          >
            <ProductCard
              item={item}
              highlightAsPromo
              cartQuantity={getItemQuantity(item.id)}
              onPress={setSelectedItem}
              onQuickAdd={(it) => {
                const hasCooking =
                  getRelevantCookingServices(
                    it,
                    data?.cookingServices || []
                  ).length > 0;
                if (hasCooking) {
                  setSelectedItem(it);
                  return;
                }
                incrementItemSimple(it);
                showToast(`تمت إضافة "${it.title}" إلى السلة`);
              }}
              onQuickDecrement={(it) => decrementItemSimple(it.id)}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="pricetag-outline" size={40} color="#94a3b8" />
            <Text style={styles.emptyTitle}>لا توجد عروض نشطة حالياً</Text>
            <Text style={styles.emptyDesc}>
              تابعنا يومياً للحصول على أحدث عروض الصيد الطازج.
            </Text>
          </View>
        }
      />

      <FloatingCartBar />

      <ItemDetailModal
        item={selectedItem}
        cookingServices={data?.cookingServices || []}
        phone1={poster.phone1}
        onClose={() => setSelectedItem(null)}
        onAddToCart={addItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  listContent: {
    padding: 14,
    paddingBottom: 24,
  },
  promoBanner: {
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.amberLight,
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  promoText: {
    flex: 1,
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: "#92400e",
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 20,
  },
  emptyTitle: {
    marginTop: 10,
    fontSize: 15,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  emptyDesc: {
    marginTop: 4,
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: "center",
  },
});
