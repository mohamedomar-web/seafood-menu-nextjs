import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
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
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdminItemCard } from "@/components/admin/AdminItemCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { CookingServicesModal } from "@/components/admin/CookingServicesModal";
import { ItemEditorModal } from "@/components/admin/ItemEditorModal";
import { PosterExportModal } from "@/components/admin/PosterExportModal";
import { SmartImportModal } from "@/components/admin/SmartImportModal";
import { StoreSettingsModal } from "@/components/admin/StoreSettingsModal";
import { COLORS, FONTS, rtlInputStyle, rtlRow } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useStorefront } from "@/context/StorefrontContext";
import { useToast } from "@/context/ToastContext";
import { useHorizontalCategorySwipe } from "@/hooks/useHorizontalCategorySwipe";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import {
  ApiError,
  fetchAdminData,
  resetAdminMenu,
  saveAdminMenu,
} from "@/services/api";
import type {
  AdminData,
  CookingService,
  MenuItem,
  ParsedMenuResult,
  PosterSettings,
} from "@/types";
import { normalizeArabic } from "@/utils/arabic";

const CATEGORY_PILLS = [
  { id: "all", label: "الكل" },
  { id: "fish", label: "أسماك" },
  { id: "shrimp", label: "جمبري" },
  { id: "frozen", label: "مجمدات" },
  { id: "sides", label: "أرز وسلطات" },
] as const;

type ConfirmState = {
  title: string;
  message: string;
  confirmLabel: string;
  tone: "danger" | "warning";
  onConfirm: () => void;
} | null;

export default function AdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { isTablet, adminColumns, maxContentWidth } = useResponsiveLayout();
  const { isAuthenticated, checking, logout } = useAuth();
  const { refresh: refreshStorefront } = useStorefront();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [unsavedCount, setUnsavedCount] = useState(0);
  const [historyStack, setHistoryStack] = useState<MenuItem[][]>([]);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [cookingServices, setCookingServices] = useState<CookingService[]>([]);
  const [heroDealId, setHeroDealId] = useState("");
  const [posterSettings, setPosterSettings] = useState<PosterSettings | null>(
    null
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");

  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editorVisible, setEditorVisible] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [cookingVisible, setCookingVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [posterVisible, setPosterVisible] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  const adminCategoryIds = useMemo(
    () => CATEGORY_PILLS.map((p) => p.id),
    []
  );
  const { panHandlers, slideStyle } = useHorizontalCategorySwipe({
    categories: adminCategoryIds,
    activeCategory: filter,
    onSelect: setFilter,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data: AdminData = await fetchAdminData();
      setItems(data.items);
      setCookingServices(data.cookingServices);
      setHeroDealId(data.heroDealId);
      setPosterSettings(data.posterSettings);
      setDirty(false);
      setUnsavedCount(0);
      setHistoryStack([]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout();
        router.replace("/admin/login");
        return;
      }
      showToast(
        err instanceof Error ? err.message : "تعذر تحميل بيانات الإدارة."
      );
    } finally {
      setLoading(false);
    }
  }, [logout, showToast]);

  useEffect(() => {
    if (!checking && !isAuthenticated) {
      router.replace("/admin/login");
    } else if (!checking && isAuthenticated) {
      loadData();
    }
  }, [checking, isAuthenticated, loadData]);

  const stats = useMemo(() => {
    const availableCount = items.filter((it) => it.available).length;
    const hiddenCount = items.length - availableCount;
    const offersCount = items.filter(
      (it) => it.category.includes("offers") || Boolean(it.oldPrice)
    ).length;
    return { availableCount, hiddenCount, offersCount };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = normalizeArabic(search);
    return items.filter((it) => {
      if (filter === "available" && !it.available) return false;
      if (filter === "hidden" && it.available) return false;
      if (filter === "offers" && !it.category.includes("offers") && !it.oldPrice)
        return false;
      if (
        filter !== "all" &&
        filter !== "available" &&
        filter !== "hidden" &&
        filter !== "offers" &&
        !it.category.includes(filter)
      ) {
        return false;
      }
      if (!q) return true;
      return normalizeArabic(`${it.title} ${it.desc}`).includes(q);
    });
  }, [items, filter, search]);

  async function handlePublish() {
    if (!posterSettings) return;
    setSaving(true);
    try {
      const res = await saveAdminMenu({
        items,
        cookingServices,
        heroDealId,
        posterSettings,
      });
      setItems(res.data.items);
      setCookingServices(res.data.cookingServices);
      setHeroDealId(res.data.heroDealId);
      setPosterSettings(res.data.posterSettings);
      setDirty(false);
      setUnsavedCount(0);
      setHistoryStack([]);
      await refreshStorefront();
      showToast("تم حفظ ونشر التعديلات بنجاح");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "تعذر الحفظ.");
    } finally {
      setSaving(false);
    }
  }

  const pushHistory = useCallback((snapshot: MenuItem[]) => {
    setHistoryStack((prev) => [snapshot.map((it) => ({ ...it })), ...prev].slice(0, 10));
  }, []);

  function handleUndoStep() {
    if (historyStack.length === 0) return;
    const [latest, ...rest] = historyStack;
    setItems(latest);
    setHistoryStack(rest);
    setUnsavedCount((c) => Math.max(0, c - 1));
    showToast("تم التراجع عن آخر خطوة");
  }

  function handleApplyImport(
    parsed: ParsedMenuResult,
    mode: "hide_unlisted" | "merge"
  ) {
    pushHistory(items);
    setItems((prev) => {
      const base =
        mode === "hide_unlisted"
          ? prev.map((it) => ({ ...it, available: false }))
          : [...prev];

      for (const imp of parsed.items) {
        const normImp = normalizeArabic(imp.title);
        const idx = base.findIndex(
          (it) => normalizeArabic(it.title) === normImp
        );
        if (idx !== -1) {
          base[idx] = {
            ...base[idx],
            price: imp.price || base[idx].price,
            oldPrice: imp.old_price || "",
            unit: imp.unit || base[idx].unit,
            badge: imp.badge || base[idx].badge,
            desc: imp.desc || base[idx].desc,
            available: true,
          };
        } else {
          base.push({
            id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title: imp.title,
            price: imp.price,
            oldPrice: imp.old_price || "",
            unit: imp.unit || "ج.م / كيلو",
            category: imp.category || "fish",
            badge: imp.badge || "",
            desc: imp.desc || "",
            image: imp.image || "tilapia.webp",
            available: true,
          });
        }
      }
      return base;
    });
    if (parsed.cookingServices?.length) {
      setCookingServices(parsed.cookingServices);
    }
    setDirty(true);
    setUnsavedCount((c) => c + 1);
    showToast(`تم استيراد ${parsed.items.length} صنف للمسودة`);
  }

  async function handleResetDefaults() {
    setLoading(true);
    try {
      const res = await resetAdminMenu();
      setItems(res.data.items);
      setCookingServices(res.data.cookingServices);
      setHeroDealId(res.data.heroDealId);
      setPosterSettings(res.data.posterSettings);
      setDirty(false);
      setUnsavedCount(0);
      setHistoryStack([]);
      await refreshStorefront();
      showToast("تمت استعادة القائمة الافتراضية");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "تعذر استعادة القائمة الافتراضية."
      );
    } finally {
      setLoading(false);
    }
  }

  if (checking || (loading && items.length === 0)) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>جاري تحميل لوحة التحكم...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        pageName="لوحة الإدارة"
        pageIcon="shield-checkmark-outline"
        subtitle={`${stats.availableCount} / ${items.length} متاح`}
        leadingAction={
          <Pressable
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/");
            }}
            style={styles.headerIconBtn}
            hitSlop={8}
          >
            <Ionicons name="arrow-forward" size={20} color="#ffffff" />
          </Pressable>
        }
        trailing={
          <Pressable
            onPress={() =>
              setConfirmState({
                title: "تسجيل الخروج",
                message: "هل تريد تسجيل الخروج من لوحة الإدارة؟",
                confirmLabel: "خروج",
                tone: "danger",
                onConfirm: async () => {
                  setConfirmState(null);
                  await logout();
                  router.replace("/");
                },
              })
            }
            style={[styles.headerIconBtn, styles.logoutIconBtn]}
            hitSlop={8}
          >
            <Ionicons name="log-out-outline" size={20} color="#fca5a5" />
          </Pressable>
        }
      >
        <View style={[styles.actionsGrid, { flexDirection: rtlRow(), marginTop: 12 }]}>
          <Pressable
            onPress={() => setImportVisible(true)}
            style={styles.actionTile}
          >
            <View
              style={[
                styles.actionIconCircle,
                { backgroundColor: "rgba(139, 92, 246, 0.22)" },
              ]}
            >
              <Ionicons name="camera" size={18} color="#c4b5fd" />
            </View>
            <Text style={styles.actionTileText} numberOfLines={1}>
              استيراد صورة
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setEditingItem(null);
              setEditorVisible(true);
            }}
            style={styles.actionTile}
          >
            <View
              style={[
                styles.actionIconCircle,
                { backgroundColor: "rgba(234, 88, 12, 0.24)" },
              ]}
            >
              <Ionicons name="add-circle" size={18} color="#fb923c" />
            </View>
            <Text style={styles.actionTileText} numberOfLines={1}>
              إضافة صنف
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCookingVisible(true)}
            style={styles.actionTile}
          >
            <View
              style={[
                styles.actionIconCircle,
                { backgroundColor: "rgba(14, 165, 233, 0.22)" },
              ]}
            >
              <Ionicons name="flame" size={18} color="#7dd3fc" />
            </View>
            <Text style={styles.actionTileText} numberOfLines={1}>
              التسوية
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSettingsVisible(true)}
            style={styles.actionTile}
          >
            <View
              style={[
                styles.actionIconCircle,
                { backgroundColor: "rgba(245, 158, 11, 0.22)" },
              ]}
            >
              <Ionicons name="settings" size={18} color="#fcd34d" />
            </View>
            <Text style={styles.actionTileText} numberOfLines={1}>
              الإعدادات
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => setPosterVisible(true)}
          style={[styles.posterCta, { flexDirection: rtlRow() }]}
        >
          <View style={[styles.posterCtaRight, { flexDirection: rtlRow() }]}>
            <Ionicons name="logo-whatsapp" size={18} color="#34d399" />
            <Text style={styles.posterCtaText}>
              تصدير صورة المنيو ومشاركتها على واتساب
            </Text>
          </View>
          <Ionicons name="image-outline" size={18} color="#cbd5e1" />
        </Pressable>
      </ScreenHeader>

      <Animated.View style={[{ flex: 1 }, slideStyle]} {...panHandlers}>
        <FlatList
          key={`admin-grid-${adminColumns}`}
          numColumns={adminColumns}
          columnWrapperStyle={
            adminColumns > 1
              ? { flexDirection: rtlRow(), gap: 12 }
              : undefined
          }
          data={filteredItems}
        keyExtractor={(it) => it.id}
        contentContainerStyle={[
          styles.listContent,
          isTablet && { padding: 20 },
          dirty && { paddingBottom: 96 + insets.bottom },
          {
            maxWidth: maxContentWidth,
            width: "100%",
            alignSelf: "center",
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadData}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={[styles.kpiRow, { flexDirection: rtlRow() }]}>
              {[
                { id: "all", label: "الكل", count: items.length },
                { id: "available", label: "متاح", count: stats.availableCount },
                { id: "hidden", label: "مخفي", count: stats.hiddenCount },
                { id: "offers", label: "عروض", count: stats.offersCount },
              ].map((kpi) => {
                const active = filter === kpi.id;
                return (
                  <Pressable
                    key={kpi.id}
                    onPress={() => setFilter(kpi.id)}
                    style={[styles.kpiCard, active && styles.kpiCardActive]}
                  >
                    <Text
                      style={[
                        styles.kpiCount,
                        active && { color: "#ffffff" },
                      ]}
                    >
                      {kpi.count}
                    </Text>
                    <Text
                      style={[
                        styles.kpiLabel,
                        active && { color: "#e2e8f0" },
                      ]}
                    >
                      {kpi.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.searchBox, { flexDirection: rtlRow() }]}>
              <Ionicons name="search" size={18} color={COLORS.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="بحث في الأصناف..."
                placeholderTextColor="#94a3b8"
                style={[styles.searchInput, rtlInputStyle]}
              />
              {Boolean(search) && (
                <Pressable onPress={() => setSearch("")} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.filterRow,
                { flexDirection: rtlRow() },
              ]}
            >
              {CATEGORY_PILLS.map((pill) => {
                const active = filter === pill.id;
                return (
                  <Pressable
                    key={pill.id}
                    onPress={() => setFilter(pill.id)}
                    style={[styles.pill, active && styles.pillActive]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        active && styles.pillTextActive,
                      ]}
                    >
                      {pill.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={
              adminColumns > 1
                ? {
                    flex: 1,
                    maxWidth: `${100 / adminColumns}%` as `${number}%`,
                  }
                : undefined
            }
          >
            <AdminItemCard
            item={item}
            isHero={heroDealId === item.id}
            onPriceChange={(val) => {
              setItems((prev) =>
                prev.map((it) =>
                  it.id === item.id ? { ...it, price: val } : it
                )
              );
              setDirty(true);
            }}
            onToggleAvailable={(val) => {
              pushHistory(items);
              setItems((prev) =>
                prev.map((it) =>
                  it.id === item.id ? { ...it, available: val } : it
                )
              );
              setDirty(true);
              setUnsavedCount((c) => c + 1);
            }}
            onSetHero={() => {
              setHeroDealId(item.id);
              setDirty(true);
              setUnsavedCount((c) => c + 1);
              showToast(`تم تعيين "${item.title}" كعرض الهيرو`);
            }}
            onEdit={() => {
              setEditingItem(item);
              setEditorVisible(true);
            }}
            onDelete={() =>
              setConfirmState({
                title: "حذف الصنف",
                message: `هل تريد حذف "${item.title}" من المنيو؟`,
                confirmLabel: "حذف",
                tone: "danger",
                onConfirm: () => {
                  setConfirmState(null);
                  pushHistory(items);
                  setItems((prev) => prev.filter((it) => it.id !== item.id));
                  setDirty(true);
                  setUnsavedCount((c) => c + 1);
                  showToast("تم حذف الصنف من المسودة");
                },
              })
            }
          />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={34} color="#94a3b8" />
            <Text style={styles.emptyText}>لا توجد أصناف مطابقة</Text>
          </View>
        }
      />
      </Animated.View>

      {dirty && (
        <View
          style={[
            styles.stickyBar,
            {
              paddingBottom: Math.max(insets.bottom, 12),
              flexDirection: rtlRow(),
            },
          ]}
        >
          <Pressable
            onPress={handlePublish}
            disabled={saving}
            style={[styles.publishBtn, { flexDirection: rtlRow() }]}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-done" size={18} color="#ffffff" />
                <Text style={styles.publishText}>
                  {unsavedCount > 0
                    ? `حفظ ونشر (${unsavedCount})`
                    : "حفظ ونشر على الموقع والتطبيق"}
                </Text>
              </>
            )}
          </Pressable>
          {historyStack.length > 0 && (
            <Pressable
              onPress={handleUndoStep}
              style={[styles.discardBtn, { flexDirection: rtlRow(), alignItems: "center", gap: 4 }]}
            >
              <Ionicons name="arrow-undo-outline" size={16} color={COLORS.text} />
              <Text style={styles.discardText}>تراجع خطوة</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() =>
              setConfirmState({
                title: "تراجع عن التعديلات",
                message: "سيتم تجاهل جميع التغييرات غير المحفوظة.",
                confirmLabel: "تراجع",
                tone: "warning",
                onConfirm: () => {
                  setConfirmState(null);
                  loadData();
                },
              })
            }
            style={styles.discardBtn}
          >
            <Text style={styles.discardText}>إلغاء الكل</Text>
          </Pressable>
        </View>
      )}

      <ItemEditorModal
        visible={editorVisible}
        item={editingItem}
        onClose={() => setEditorVisible(false)}
        onSave={(saved, isNew) => {
          setItems((prev) =>
            isNew
              ? [saved, ...prev]
              : prev.map((it) => (it.id === saved.id ? saved : it))
          );
          setDirty(true);
          showToast(isNew ? "تمت إضافة الصنف للمسودة" : "تم تحديث الصنف");
        }}
      />

      <SmartImportModal
        visible={importVisible}
        onClose={() => setImportVisible(false)}
        onApply={handleApplyImport}
      />

      <CookingServicesModal
        visible={cookingVisible}
        services={cookingServices}
        onClose={() => setCookingVisible(false)}
        onSave={(next) => {
          setCookingServices(next);
          setDirty(true);
          showToast("تم تحديث خدمات التسوية");
        }}
      />

      {posterSettings && (
        <StoreSettingsModal
          visible={settingsVisible}
          posterSettings={posterSettings}
          onClose={() => setSettingsVisible(false)}
          onSave={(next) => {
            setPosterSettings(next);
            setDirty(true);
            showToast("تم تحديث إعدادات المحل");
          }}
          onResetDefaults={handleResetDefaults}
        />
      )}

      {posterSettings && (
        <PosterExportModal
          visible={posterVisible}
          items={items}
          cookingServices={cookingServices}
          posterSettings={posterSettings}
          isDirty={dirty}
          saving={saving}
          onSaveNow={handlePublish}
          onClose={() => setPosterVisible(false)}
        />
      )}

      <ConfirmModal
        visible={Boolean(confirmState)}
        title={confirmState?.title || ""}
        message={confirmState?.message || ""}
        confirmLabel={confirmState?.confirmLabel || "تأكيد"}
        tone={confirmState?.tone || "danger"}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.bg,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13.5,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 14,
    paddingBottom: 14,
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  headerRow: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutIconBtn: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
  },
  headerCenter: {
    alignItems: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 16.5,
    fontFamily: FONTS.black,
  },
  headerSub: {
    color: "#94a3b8",
    fontSize: 11,
    fontFamily: FONTS.semiBold,
  },
  actionsGrid: {
    gap: 8,
  },
  actionTile: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    gap: 5,
  },
  actionIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTileText: {
    color: "#f8fafc",
    fontSize: 10.5,
    fontFamily: FONTS.bold,
  },
  posterCta: {
    marginTop: 10,
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(5, 150, 105, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.35)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  posterCtaRight: {
    alignItems: "center",
    gap: 8,
  },
  posterCtaText: {
    color: "#ecfdf5",
    fontSize: 12.5,
    fontFamily: FONTS.bold,
  },
  listContent: {
    padding: 14,
    paddingBottom: 28,
  },
  kpiRow: {
    gap: 8,
    marginBottom: 12,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiCardActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  kpiCount: {
    fontSize: 16,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  kpiLabel: {
    fontSize: 11,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  searchBox: {
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    paddingVertical: 2,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 12,
  },
  pill: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillText: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  pillTextActive: {
    color: "#ffffff",
  },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    marginTop: 8,
    fontSize: 13.5,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  stickyBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  publishBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.emerald,
    paddingVertical: 12,
    borderRadius: 12,
  },
  publishText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontFamily: FONTS.black,
  },
  discardBtn: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
  },
  discardText: {
    color: COLORS.text,
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
});
