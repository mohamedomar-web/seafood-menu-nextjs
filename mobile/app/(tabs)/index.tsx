import React, {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CookingServicesCard } from "@/components/CookingServicesCard";
import { FloatingCartBar } from "@/components/FloatingCartBar";
import { HeroDealCard } from "@/components/HeroDealCard";
import { ItemDetailModal } from "@/components/ItemDetailModal";
import { MenuSkeleton } from "@/components/MenuSkeleton";
import { ProductCard } from "@/components/ProductCard";
import { HeaderPill, ScreenHeader } from "@/components/ScreenHeader";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import {
  CUSTOMER_CATEGORY_TABS,
  DEFAULT_POSTER_SETTINGS,
} from "@/constants/catalog";
import { COLORS, FONTS, rtlInputStyle, rtlRow } from "@/constants/theme";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useOrdersHistory } from "@/context/OrdersHistoryContext";
import { useStorefront } from "@/context/StorefrontContext";
import { useToast } from "@/context/ToastContext";
import { useHorizontalCategorySwipe } from "@/hooks/useHorizontalCategorySwipe";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import type { MenuItem } from "@/types";
import { normalizeArabic, parseNumericPrice } from "@/utils/arabic";
import { getRelevantCookingServices } from "@/utils/cooking";
import { getCairoStoreStatus } from "@/utils/storeHours";
import {
  formatSingleItemWhatsAppMessage,
  openWhatsApp,
} from "@/utils/contact";

type SortMode = "default" | "price_asc" | "price_desc" | "offers";

const SORT_OPTIONS: Array<{ id: SortMode; label: string }> = [
  { id: "default", label: "الافتراضي" },
  { id: "price_asc", label: "الأقل سعراً" },
  { id: "price_desc", label: "الأعلى سعراً" },
  { id: "offers", label: "العروض أولاً" },
];

export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet, gridColumns, maxContentWidth } = useResponsiveLayout();
  const { data, loading, refreshing, error, fromCache, updatedAt, refresh } =
    useStorefront();
  const {
    totalCount,
    getItemQuantity,
    addItem,
    incrementItemSimple,
    decrementItemSimple,
  } = useCart();
  const { favoriteIds, favoriteCount } = useFavorites();
  const { profile, recordOrder } = useOrdersHistory();
  const { showToast } = useToast();

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [sortSheetVisible, setSortSheetVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const storeStatus = getCairoStoreStatus();

  const categoryIds = useMemo(
    () => CUSTOMER_CATEGORY_TABS.map((t) => t.id),
    []
  );
  const { panHandlers, slideStyle } = useHorizontalCategorySwipe({
    categories: categoryIds,
    activeCategory,
    onSelect: setActiveCategory,
  });

  const categoryScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const pillOffsetsRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const x = pillOffsetsRef.current[activeCategory];
    if (typeof x === "number" && categoryScrollRef.current) {
      categoryScrollRef.current.scrollTo({
        x: Math.max(0, x - 80),
        animated: true,
      });
    }
  }, [activeCategory]);

  const poster = data?.posterSettings || DEFAULT_POSTER_SETTINGS;

  const handleQuickAdd = useCallback(
    (it: MenuItem) => {
      const hasCooking =
        getRelevantCookingServices(it, data?.cookingServices || []).length > 0;
      if (hasCooking) {
        setSelectedItem(it);
        return;
      }
      incrementItemSimple(it);
      showToast(`تمت إضافة "${it.title}" إلى السلة`);
    },
    [data?.cookingServices, incrementItemSimple, showToast]
  );

  const handleQuickDecrement = useCallback(
    (it: MenuItem) => decrementItemSimple(it.id),
    [decrementItemSimple]
  );
  const availableItems = useMemo(
    () => (data?.items || []).filter((it) => it.available),
    [data?.items]
  );

  const filteredItems = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    const list = availableItems.filter((item) => {
      const matchesCat =
        activeCategory === "all" ||
        (activeCategory === "favorites"
          ? favoriteIds.includes(item.id)
          : item.category.includes(activeCategory));
      if (!matchesCat) return false;
      if (!q) return true;
      const text = normalizeArabic(`${item.title} ${item.desc}`);
      return text.includes(q);
    });

    if (sortMode === "default") return list;
    const sorted = [...list];
    if (sortMode === "offers") {
      sorted.sort((a, b) => {
        const aOff = a.oldPrice || a.category.includes("offers") ? 0 : 1;
        const bOff = b.oldPrice || b.category.includes("offers") ? 0 : 1;
        return aOff - bOff;
      });
    } else if (sortMode === "price_asc" || sortMode === "price_desc") {
      sorted.sort((a, b) => {
        const pa = parseNumericPrice(a.price);
        const pb = parseNumericPrice(b.price);
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return sortMode === "price_asc" ? pa - pb : pb - pa;
      });
    }
    return sorted;
  }, [availableItems, activeCategory, searchQuery, favoriteIds, sortMode]);

  const freshnessText = useMemo(() => {
    if (!updatedAt) return "";
    try {
      const d = new Date(updatedAt);
      if (Number.isNaN(d.getTime())) return "";
      const formatted = new Intl.DateTimeFormat("ar-EG", {
        timeZone: "Africa/Cairo",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }).format(d);
      return `آخر تحديث للأسعار: ${formatted}`;
    } catch {
      return "";
    }
  }, [updatedAt]);

  if (loading && !data) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <MenuSkeleton />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Ionicons name="cloud-offline-outline" size={48} color={COLORS.danger} />
        <Text style={styles.errorTitle}>تعذر الاتصال بالخادم</Text>
        <Text style={styles.errorDesc}>{error}</Text>
        <Pressable onPress={refresh} style={styles.retryBtn}>
          <Text style={styles.retryText}>إعادة المحاولة</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        pageName="المنيو"
        pageIcon="restaurant-outline"
        trailing={
          <HeaderPill
            label={storeStatus.isOpen ? "مفتوح الآن" : "حجز مسبق"}
            tone={storeStatus.isOpen ? "emerald" : "amber"}
            dotColor={storeStatus.isOpen ? "#34d399" : "#fbbf24"}
          />
        }
      >
        {fromCache && (
          <View style={[styles.offlineBanner, { flexDirection: rtlRow() }]}>
            <Ionicons name="cloud-offline" size={14} color="#fcd34d" />
            <Text style={styles.offlineText}>
              وضع عدم الاتصال — يتم عرض آخر أسعار محفوظة
            </Text>
          </View>
        )}
      </ScreenHeader>

      <View style={styles.stickyControls}>
        <View
          style={{
            maxWidth: maxContentWidth,
            width: "100%",
            alignSelf: "center",
          }}
        >
          <View style={[styles.searchRow, { flexDirection: rtlRow() }]}>
            <View style={[styles.searchBox, { flexDirection: rtlRow() }]}>
              <Ionicons
                name="search"
                size={18}
                color={COLORS.textMuted}
                style={{ marginHorizontal: 4 }}
              />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="ابحث عن صنف (بلطي، جمبري، بوري)"
                placeholderTextColor="#94a3b8"
                style={[styles.searchInput, rtlInputStyle]}
              />
              {Boolean(searchQuery) && (
                <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={() => setSortSheetVisible(true)}
              style={[
                styles.sortIconBtn,
                sortMode !== "default" && styles.sortIconBtnActive,
              ]}
              hitSlop={6}
            >
              <Ionicons
                name="swap-vertical-outline"
                size={20}
                color={sortMode !== "default" ? COLORS.primary : COLORS.text}
              />
              {sortMode !== "default" && <View style={styles.sortDot} />}
            </Pressable>
          </View>

          <ScrollView
            ref={categoryScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.tabsRow,
              { flexDirection: rtlRow() },
            ]}
          >
            {CUSTOMER_CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onLayout={(e) => {
                    pillOffsetsRef.current[tab.id] = e.nativeEvent.layout.x;
                  }}
                  onPress={() => setActiveCategory(tab.id)}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                >
                  <Text
                    style={[styles.tabText, active && styles.tabTextActive]}
                  >
                    {tab.id === "favorites" && favoriteCount > 0
                      ? `${tab.label} (${favoriteCount})`
                      : tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <Animated.View style={[{ flex: 1 }, slideStyle]} {...panHandlers}>
        <FlatList
          key={`menu-grid-${gridColumns}`}
          numColumns={gridColumns}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          columnWrapperStyle={
            gridColumns > 1
              ? { flexDirection: rtlRow(), gap: 12 }
              : undefined
          }
          data={filteredItems}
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
          <View>
            {data?.heroDeal && activeCategory === "all" && !searchQuery && (
              <HeroDealCard
                deal={data.heroDeal}
                phone1={poster.phone1}
                onPress={setSelectedItem}
                onWhatsApp={(deal) => {
                  const created = recordOrder({
                    items: [
                      {
                        cartKey: `${deal.id}::::`,
                        item: deal,
                        quantity: 1,
                      },
                    ],
                    estimatedGrandTotal: parseNumericPrice(deal.price) ?? 0,
                    mode: profile.mode,
                    address:
                      profile.mode === "delivery"
                        ? profile.address || undefined
                        : undefined,
                    paymentMethod: profile.paymentMethod,
                  });
                  openWhatsApp(
                    poster.phone1,
                    formatSingleItemWhatsAppMessage(deal, {
                      orderNumber: created.orderNumber,
                    })
                  );
                }}
              />
            )}

            <View style={[styles.metaBar, { flexDirection: rtlRow() }]}>
              <View style={[styles.metaRight, { flexDirection: rtlRow() }]}>
                <Text style={styles.metaCount}>
                  عرض {filteredItems.length} صنف
                </Text>
                {sortMode !== "default" && (
                  <Pressable
                    onPress={() => setSortMode("default")}
                    style={[styles.activeSortChip, { flexDirection: rtlRow() }]}
                  >
                    <Text style={styles.activeSortText}>
                      {SORT_OPTIONS.find((o) => o.id === sortMode)?.label}
                    </Text>
                    <Ionicons name="close" size={13} color={COLORS.primary} />
                  </Pressable>
                )}
              </View>
              {Boolean(freshnessText) && (
                <Text style={styles.freshnessText} numberOfLines={1}>
                  {freshnessText}
                </Text>
              )}
            </View>
          </View>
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
              cartQuantity={getItemQuantity(item.id)}
              onPress={setSelectedItem}
              onQuickAdd={handleQuickAdd}
              onQuickDecrement={handleQuickDecrement}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={36} color="#94a3b8" />
            <Text style={styles.emptyTitle}>لا توجد أصناف مطابقة لبحثك</Text>
            <Pressable
              onPress={() => {
                setSearchQuery("");
                setActiveCategory("all");
              }}
              style={styles.resetBtn}
            >
              <Text style={styles.resetBtnText}>عرض كل الأصناف</Text>
            </Pressable>
          </View>
        }
        ListFooterComponent={
          <CookingServicesCard
            services={data?.cookingServices || []}
            cookingNote={poster.cooking_note}
            phone1={poster.phone1}
          />
        }
      />
      </Animated.View>

      <FloatingCartBar />

      <ItemDetailModal
        item={selectedItem}
        cookingServices={data?.cookingServices || []}
        phone1={poster.phone1}
        onClose={() => setSelectedItem(null)}
        onAddToCart={addItem}
      />

      <SwipeDownSheet
        visible={sortSheetVisible}
        onClose={() => setSortSheetVisible(false)}
        title="ترتيب الأصناف"
        maxHeight="45%"
      >
        <View style={{ gap: 8 }}>
          {SORT_OPTIONS.map((opt) => {
            const active = sortMode === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => {
                  setSortMode(opt.id);
                  setSortSheetVisible(false);
                }}
                style={[
                  styles.sortOptionRow,
                  { flexDirection: rtlRow() },
                  active && styles.sortOptionRowActive,
                ]}
              >
                <Text
                  style={[
                    styles.sortOptionText,
                    active && styles.sortOptionTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
                {active && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={COLORS.primary}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </SwipeDownSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: COLORS.bg,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  errorTitle: {
    marginTop: 12,
    fontSize: 17,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  errorDesc: {
    marginTop: 4,
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: "center",
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontFamily: FONTS.bold,
  },
  offlineBanner: {
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingVertical: 6,
    borderRadius: 10,
  },
  offlineText: {
    color: "#fcd34d",
    fontSize: 11,
    fontFamily: FONTS.semiBold,
  },
  listContent: {
    padding: 14,
    paddingBottom: 24,
  },
  stickyControls: {
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    zIndex: 9,
  },
  searchRow: {
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  searchBox: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sortIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  sortIconBtnActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  sortDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    paddingVertical: 2,
  },
  tabsRow: {
    gap: 8,
    paddingBottom: 6,
  },
  metaBar: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  metaRight: {
    alignItems: "center",
    gap: 8,
  },
  metaCount: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  activeSortChip: {
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: "#fed7aa",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  activeSortText: {
    fontSize: 11,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  sortOptionRow: {
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sortOptionRowActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  sortOptionText: {
    fontSize: 14,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  sortOptionTextActive: {
    color: COLORS.primary,
  },
  freshnessText: {
    fontSize: 10.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.emerald,
  },
  tabPill: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  tabTextActive: {
    color: "#ffffff",
  },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginVertical: 12,
  },
  emptyTitle: {
    marginTop: 8,
    fontSize: 14.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginBottom: 12,
  },
  resetBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
  },
  resetBtnText: {
    color: "#ffffff",
    fontSize: 12.5,
    fontFamily: FONTS.bold,
  },
});
