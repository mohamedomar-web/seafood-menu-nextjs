import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { CachedImage } from "@/components/CachedImage";
import { ItemDetailModal } from "@/components/ItemDetailModal";
import { OrdersHistoryModal } from "@/components/OrdersHistoryModal";
import { HeaderPill, ScreenHeader } from "@/components/ScreenHeader";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { DEFAULT_POSTER_SETTINGS } from "@/constants/catalog";
import {
  COLORS,
  FONTS,
  rtlAlignStart,
  rtlInputStyle,
  rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useCart } from "@/context/CartContext";
import { useOrdersHistory } from "@/context/OrdersHistoryContext";
import { useStorefront } from "@/context/StorefrontContext";
import { useToast } from "@/context/ToastContext";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { API_BASE_URL } from "@/services/api";
import { parseNumericPrice, resolveRemoteImageUrl } from "@/utils/arabic";
import { isWeightBasedUnit, parseCookingPrice } from "@/utils/cooking";
import type { CartItem } from "@/types";
import {
  formatCartWhatsAppMessage,
  openPhoneCall,
  openWhatsApp,
} from "@/utils/contact";

const PAYMENT_METHODS = [
  "كاش عند الاستلام",
  "فودافون كاش",
  "أورانج كاش",
] as const;

export default function CartScreen() {
  const { isTablet, maxContentWidth, maxFormWidth } = useResponsiveLayout();
  const { data } = useStorefront();
  const {
    items,
    estimatedSubtotal,
    estimatedCookingTotal,
    estimatedGrandTotal,
    hasUnpricedItems,
    hasUnpricedCooking,
    addItem,
    updateQuantity,
    updateCartItem,
    removeItem,
    clearCart,
  } = useCart();
  const { profile, updateProfile, orders, recordOrder } = useOrdersHistory();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"delivery" | "pickup">(profile.mode);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [paymentMethod, setPaymentMethod] =
    useState<(typeof PAYMENT_METHODS)[number]>(profile.paymentMethod);
  const [confirmClear, setConfirmClear] = useState(false);
  const [ordersVisible, setOrdersVisible] = useState(false);
  const [detailsSheetVisible, setDetailsSheetVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CartItem | null>(null);
  const [lastSentOrder, setLastSentOrder] = useState<{
    orderNumber: string;
    total: number;
  } | null>(null);

  useEffect(() => {
    setMode(profile.mode);
    setName(profile.name);
    setPhone(profile.phone);
    setAddress(profile.address);
    setPaymentMethod(profile.paymentMethod);
  }, [profile.mode, profile.name, profile.phone, profile.address, profile.paymentMethod]);

  const poster = data?.posterSettings || DEFAULT_POSTER_SETTINGS;

  function handleSendWhatsApp() {
    if (items.length === 0) return;
    if (mode === "delivery" && !address.trim()) {
      showToast("من فضلك أدخل عنوان التوصيل أولاً");
      setDetailsSheetVisible(true);
      return;
    }
    const created = recordOrder({
      items,
      estimatedGrandTotal,
      mode,
      address: mode === "delivery" ? address.trim() : undefined,
      paymentMethod,
    });
    const msg = formatCartWhatsAppMessage(items, {
      orderNumber: created.orderNumber,
      mode,
      name,
      phone,
      address,
      paymentMethod,
    });
    openWhatsApp(poster.phone1, msg);
    setLastSentOrder({
      orderNumber: created.orderNumber,
      total: estimatedGrandTotal,
    });
  }

  function handleReorder(pastItems: typeof items) {
    const liveMap = new Map((data?.items || []).map((it) => [it.id, it]));
    let addedCount = 0;
    let skippedCount = 0;

    for (const entry of pastItems) {
      const liveItem = liveMap.get(entry.item.id);
      if (!liveItem || !liveItem.available) {
        skippedCount += 1;
        continue;
      }
      addItem(liveItem, {
        quantity: entry.quantity,
        cookingService: entry.cookingService,
        cookingPrice: entry.cookingPrice,
        notes: entry.notes,
      });
      addedCount += 1;
    }

    if (addedCount === 0) {
      showToast("الأصناف السابقة غير متاحة حالياً في المنيو");
      return;
    }
    if (skippedCount > 0) {
      showToast(`تمت إضافة ${addedCount} صنف بأسعار اليوم (تخطي ${skippedCount} غير متاح)`);
    } else {
      showToast("تمت إعادة إضافة الطلب للسلة بأسعار اليوم");
    }
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        pageName="سلة الطلبات"
        pageIcon="cart-outline"
        subtitle={items.length > 0 ? `${items.length} صنف` : undefined}
        maxWidth={isTablet ? maxContentWidth : maxFormWidth}
        trailing={
          items.length > 0 ? (
            <HeaderPill
              label="تفريغ السلة"
              tone="danger"
              onPress={() => setConfirmClear(true)}
            />
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <ScrollView
          contentContainerStyle={[
            styles.emptyScroll,
            { maxWidth: maxFormWidth, width: "100%", alignSelf: "center" },
          ]}
        >
          <View style={styles.emptyWrap}>
            <Ionicons name="cart-outline" size={64} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>سلة الطلبات فارغة</Text>
            <Text style={styles.emptyDesc}>
              اختر الأسماك والجمبري من المنيو وأضفها للسلة لتجهيز رسالة الطلب عبر واتساب.
            </Text>
            <Pressable
              onPress={() => router.replace("/")}
              style={styles.browseBtn}
            >
              <Text style={styles.browseBtnText}>تصفح المنيو الآن</Text>
            </Pressable>
          </View>

          {orders.length > 0 && (
            <View style={styles.historySection}>
              <Text style={styles.sectionTitle}>طلباتك السابقة (إعادة الطلب)</Text>
              {orders.slice(0, 5).map((ord) => (
                <View key={ord.id} style={styles.historyCard}>
                  <View style={[styles.historyTop, { flexDirection: rtlRow() }]}>
                    <Text style={styles.historyItems} numberOfLines={2}>
                      {ord.items.map((i) => `${i.item.title} ×${i.quantity}`).join(" · ")}
                    </Text>
                    <Text style={styles.historyTotal}>
                      {ord.estimatedGrandTotal.toFixed(0)} ج.م
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleReorder(ord.items)}
                    style={[styles.reorderBtn, { flexDirection: rtlRow() }]}
                  >
                    <Ionicons name="refresh" size={15} color={COLORS.primary} />
                    <Text style={styles.reorderText}>أعد الطلب</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { maxWidth: maxFormWidth, width: "100%", alignSelf: "center" },
            ]}
          >
            {items.map((entry) => {
              const isWeight = isWeightBasedUnit(entry.item.unit);
              const stepDelta = isWeight ? 0.5 : 1;
              const basePrice = parseNumericPrice(entry.item.price);
              const fishTotal =
                basePrice !== null ? basePrice * entry.quantity : null;
              const cookFee = entry.cookingService
                ? parseCookingPrice(entry.cookingPrice)
                : 0;
              const cookTotal = entry.cookingService
                ? cookFee !== null
                  ? cookFee * entry.quantity
                  : null
                : 0;
              const lineTotal =
                fishTotal !== null && cookTotal !== null
                  ? fishTotal + cookTotal
                  : null;
              const isBulkCard = entry.quantity >= 5;
              const totalLabel =
                lineTotal !== null
                  ? `${lineTotal.toFixed(0)} ج.م`
                  : fishTotal !== null
                    ? `${fishTotal.toFixed(0)} ج.م + التسوية`
                    : "حسب الحجم";

              return (
                <View key={entry.cartKey} style={styles.itemCard}>
                  <View style={[styles.itemTop, { flexDirection: rtlRow() }]}>
                    <CachedImage
                      uri={resolveRemoteImageUrl(
                        entry.item.image,
                        API_BASE_URL
                      )}
                      style={styles.thumb}
                      contentFit="cover"
                    />
                    <View style={[styles.itemInfo, { alignItems: rtlAlignStart() }]}>
                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {entry.item.title}
                      </Text>
                      <Text style={styles.itemPrice}>
                        {entry.item.price} {entry.item.unit || "ج.م"}
                      </Text>
                      {Boolean(entry.cookingService) && (
                        <View
                          style={[
                            styles.metaRow,
                            { flexDirection: rtlRow() },
                          ]}
                        >
                          <Ionicons
                            name="flame-outline"
                            size={13}
                            color={COLORS.primary}
                          />
                          <Text style={styles.cookTag}>
                            {entry.cookingService}{" "}
                            {entry.cookingPrice
                              ? `(${entry.cookingPrice})`
                              : ""}
                          </Text>
                        </View>
                      )}
                      {Boolean(entry.notes) && (
                        <View
                          style={[
                            styles.metaRow,
                            { flexDirection: rtlRow() },
                          ]}
                        >
                          <Ionicons
                            name="document-text-outline"
                            size={13}
                            color={COLORS.textMuted}
                          />
                          <Text style={styles.noteTag}>{entry.notes}</Text>
                        </View>
                      )}
                    </View>

                    <View style={[styles.cardActionsCol, { flexDirection: rtlRow() }]}>
                      <Pressable
                        onPress={() => setEditingEntry(entry)}
                        style={[styles.itemEditBtn, { flexDirection: rtlRow() }]}
                        hitSlop={6}
                      >
                        <Ionicons
                          name="create-outline"
                          size={14}
                          color={COLORS.primary}
                        />
                        <Text style={styles.itemEditText}>تعديل</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => removeItem(entry.cartKey)}
                        hitSlop={8}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={20}
                          color={COLORS.danger}
                        />
                      </Pressable>
                    </View>
                  </View>

                  <View style={[styles.qtyBar, { flexDirection: rtlRow() }]}>
                    <View style={[styles.stepper, { flexDirection: rtlRow() }]}>
                      <Pressable
                        onPress={() =>
                          updateQuantity(
                            entry.cartKey,
                            entry.quantity + stepDelta
                          )
                        }
                        style={styles.stepBtn}
                      >
                        <Ionicons name="add" size={16} color={COLORS.text} />
                      </Pressable>
                      <Text style={styles.stepVal}>
                        {entry.quantity} {isWeight ? "كيلو" : "قطعة"}
                      </Text>
                      <Pressable
                        onPress={() =>
                          updateQuantity(
                            entry.cartKey,
                            entry.quantity - stepDelta
                          )
                        }
                        style={styles.stepBtn}
                      >
                        <Ionicons name="remove" size={16} color={COLORS.text} />
                      </Pressable>
                    </View>

                    <Text style={styles.lineTotal}>{totalLabel}</Text>
                  </View>

                  {isBulkCard && (
                    <View style={styles.bulkTotalBox}>
                      <View
                        style={[
                          styles.bulkTotalRow,
                          { flexDirection: rtlRow() },
                        ]}
                      >
                        <Text style={styles.bulkTotalLabel}>
                          إجمالي هذا الصنف ({entry.quantity}{" "}
                          {isWeight ? "كيلو" : "قطعة"}):
                        </Text>
                        <Text style={styles.bulkTotalVal}>{totalLabel}</Text>
                      </View>
                      {Boolean(entry.cookingService) && fishTotal !== null && (
                        <Text style={styles.bulkTotalSub}>
                          الأسماك: {fishTotal.toFixed(0)} ج.م · التسوية:{" "}
                          {cookTotal !== null
                            ? `${cookTotal.toFixed(0)} ج.م`
                            : "متغير"}
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}

            <View style={styles.deliverySummaryCard}>
              <View
                style={[styles.deliverySummaryTop, { flexDirection: rtlRow() }]}
              >
                <View
                  style={[
                    styles.deliveryModeBadge,
                    { flexDirection: rtlRow() },
                  ]}
                >
                  <Ionicons
                    name={
                      mode === "delivery"
                        ? "bicycle-outline"
                        : "storefront-outline"
                    }
                    size={17}
                    color={COLORS.primary}
                  />
                  <Text style={styles.deliveryModeTitle}>
                    {mode === "delivery" ? "توصيل للمنزل" : "استلام من المحل"}
                  </Text>
                  <View style={styles.payBadge}>
                    <Text style={styles.payBadgeText}>{paymentMethod}</Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => setDetailsSheetVisible(true)}
                  style={styles.editDetailsBtn}
                  hitSlop={6}
                >
                  <Text style={styles.editDetailsText}>تعديل</Text>
                </Pressable>
              </View>

              {mode === "delivery" &&
                (address.trim() ? (
                  <Text style={styles.deliveryAddressText} numberOfLines={2}>
                    {address.trim()}
                  </Text>
                ) : (
                  <Pressable onPress={() => setDetailsSheetVisible(true)}>
                    <Text style={styles.deliveryAddressPrompt}>
                      لم يتم إضافة عنوان التوصيل بعد — اضغط تعديل
                    </Text>
                  </Pressable>
                ))}

              {Boolean(name.trim() || phone.trim()) && (
                <Text style={styles.deliveryMetaLine} numberOfLines={1}>
                  {[name.trim(), phone.trim()].filter(Boolean).join(" · ")}
                </Text>
              )}
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryRow, { flexDirection: rtlRow() }]}>
                <Text style={styles.summarySubLabel}>إجمالي الأسماك:</Text>
                <Text style={styles.summarySubVal}>
                  {estimatedSubtotal.toFixed(0)} ج.م
                </Text>
              </View>
              {estimatedCookingTotal > 0 && (
                <View style={[styles.summaryRow, { flexDirection: rtlRow() }]}>
                  <Text style={styles.summarySubLabel}>
                    إجمالي التسوية التقديري:
                  </Text>
                  <Text style={styles.summarySubVal}>
                    {estimatedCookingTotal.toFixed(0)} ج.م
                  </Text>
                </View>
              )}
              <View
                style={[
                  styles.summaryRow,
                  styles.summaryTotalRow,
                  { flexDirection: rtlRow() },
                ]}
              >
                <Text style={styles.summaryLabel}>الإجمالي التقديري:</Text>
                <Text style={styles.summaryValue}>
                  {estimatedGrandTotal.toFixed(0)} ج.م
                </Text>
              </View>
              <Text style={styles.summaryNote}>
                {hasUnpricedItems
                  ? "• بعض الأصناف سعرها حسب الحجم/الوزن وسيتم تأكيدها في واتساب.\n"
                  : ""}
                {hasUnpricedCooking
                  ? "• بعض طرق التسوية سعرها متغير وسيتم تأكيدها في واتساب.\n"
                  : ""}
                • تكلفة التوصيل تُحسب وتُؤكد عبر واتساب حسب المنطقة.
              </Text>
            </View>
            <View style={[styles.bookingNote, { flexDirection: rtlRow() }]}>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={COLORS.navy}
              />
              <Text style={styles.bookingNoteText}>
                الحجز وتأكيد السعر والتوصيل يتم عبر واتساب أو الهاتف فقط
              </Text>
            </View>

            {orders.length > 0 && (
              <Pressable
                onPress={() => setOrdersVisible(true)}
                style={[styles.historyLinkBtn, { flexDirection: rtlRow() }]}
              >
                <Ionicons name="receipt-outline" size={16} color="#0284c7" />
                <Text style={styles.historyLinkText}>
                  سجل طلباتي وتتبع الطلب ({orders.length})
                </Text>
              </Pressable>
            )}
          </ScrollView>

          <View style={[styles.bottomBar, { flexDirection: rtlRow() }]}>
            <Pressable
              onPress={handleSendWhatsApp}
              style={[styles.waBtn, { flexDirection: rtlRow() }]}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#ffffff" />
              <Text style={styles.waBtnText}>إرسال الطلب عبر واتساب</Text>
            </Pressable>
            <Pressable
              onPress={() => openPhoneCall(poster.phone1)}
              style={styles.callBtn}
            >
              <Ionicons name="call" size={20} color="#ffffff" />
            </Pressable>
          </View>
        </>
      )}

      <ConfirmModal
        visible={confirmClear}
        title="تفريغ السلة"
        message="هل تريد حذف جميع الأصناف من السلة؟"
        confirmLabel="تفريغ"
        tone="danger"
        onConfirm={() => {
          clearCart();
          setConfirmClear(false);
          showToast("تم تفريغ السلة");
        }}
        onCancel={() => setConfirmClear(false)}
      />

      <OrdersHistoryModal
        visible={ordersVisible}
        onClose={() => setOrdersVisible(false)}
      />

      <ItemDetailModal
        item={editingEntry?.item ?? null}
        cookingServices={data?.cookingServices || []}
        phone1={poster.phone1}
        initialValues={
          editingEntry
            ? {
                quantity: editingEntry.quantity,
                cookingService: editingEntry.cookingService,
                cookingPrice: editingEntry.cookingPrice,
                notes: editingEntry.notes,
              }
            : undefined
        }
        submitLabel="حفظ التعديلات"
        onClose={() => setEditingEntry(null)}
        onAddToCart={addItem}
        onSaveEdit={(opts) => {
          if (editingEntry) {
            updateCartItem(editingEntry.cartKey, opts);
          }
        }}
      />

      <SwipeDownSheet
        visible={Boolean(lastSentOrder)}
        onClose={() => setLastSentOrder(null)}
        title="تم تجهيز الطلب لواتساب"
        maxHeight="48%"
      >
        <View style={styles.sentSheetBody}>
          <View style={styles.sentIconCircle}>
            <Ionicons name="checkmark-circle" size={40} color={COLORS.emerald} />
          </View>
          <Text style={styles.sentOrderTitle}>
            طلب {lastSentOrder?.orderNumber}
          </Text>
          <Text style={styles.sentOrderTotal}>
            الإجمالي التقديري: {lastSentOrder?.total.toFixed(0)} ج.م
          </Text>
          <Text style={styles.sentOrderHint}>
            تم حفظ الطلب في سجل طلباتك لتتمكن من متابعته أو إعادة طلبه لاحقاً.
          </Text>

          <Pressable
            onPress={() => {
              clearCart();
              setLastSentOrder(null);
              setOrdersVisible(true);
            }}
            style={styles.sentPrimaryBtn}
          >
            <Text style={styles.sentPrimaryBtnText}>
              تفريغ السلة ومتابعة الطلب
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setLastSentOrder(null)}
            style={styles.sentSecondaryBtn}
          >
            <Text style={styles.sentSecondaryBtnText}>
              الاحتفاظ بالأصناف في السلة
            </Text>
          </Pressable>
        </View>
      </SwipeDownSheet>

      <SwipeDownSheet
        visible={detailsSheetVisible}
        onClose={() => setDetailsSheetVisible(false)}
        title="بيانات الاستلام والدفع"
        maxHeight="82%"
        footer={
          <Pressable
            onPress={() => {
              setDetailsSheetVisible(false);
              showToast("تم حفظ بيانات الاستلام");
            }}
            style={styles.saveDetailsBtn}
          >
            <Text style={styles.saveDetailsBtnText}>حفظ البيانات</Text>
          </Pressable>
        }
      >
        <View style={[styles.modeRow, { flexDirection: rtlRow() }]}>
          <Pressable
            onPress={() => {
              setMode("delivery");
              updateProfile({ mode: "delivery" });
            }}
            style={[
              styles.modeBtn,
              { flexDirection: rtlRow() },
              mode === "delivery" && styles.modeBtnActive,
            ]}
          >
            <Ionicons
              name="bicycle-outline"
              size={16}
              color={mode === "delivery" ? "#ffffff" : COLORS.text}
            />
            <Text
              style={[
                styles.modeText,
                mode === "delivery" && styles.modeTextActive,
              ]}
            >
              توصيل للمنزل
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode("pickup");
              updateProfile({ mode: "pickup" });
            }}
            style={[
              styles.modeBtn,
              { flexDirection: rtlRow() },
              mode === "pickup" && styles.modeBtnActive,
            ]}
          >
            <Ionicons
              name="storefront-outline"
              size={16}
              color={mode === "pickup" ? "#ffffff" : COLORS.text}
            />
            <Text
              style={[
                styles.modeText,
                mode === "pickup" && styles.modeTextActive,
              ]}
            >
              استلام من المحل
            </Text>
          </Pressable>
        </View>

        <TextInput
          value={name}
          onChangeText={(v) => {
            setName(v);
            updateProfile({ name: v });
          }}
          placeholder="الاسم (اختياري)"
          placeholderTextColor="#94a3b8"
          style={[styles.input, rtlInputStyle]}
        />

        <TextInput
          value={phone}
          onChangeText={(v) => {
            setPhone(v);
            updateProfile({ phone: v });
          }}
          keyboardType="phone-pad"
          placeholder="رقم الموبايل (اختياري)"
          placeholderTextColor="#94a3b8"
          style={[styles.input, rtlInputStyle]}
        />

        {mode === "delivery" && (
          <TextInput
            value={address}
            onChangeText={(v) => {
              setAddress(v);
              updateProfile({ address: v });
            }}
            placeholder="العنوان بالتفصيل (المنطقة، الشارع، رقم العمارة)"
            placeholderTextColor="#94a3b8"
            style={[styles.input, rtlInputStyle]}
          />
        )}

        <View style={[styles.payRow, { flexDirection: rtlRow() }]}>
          {PAYMENT_METHODS.map((pm) => {
            const active = paymentMethod === pm;
            return (
              <Pressable
                key={pm}
                onPress={() => {
                  setPaymentMethod(pm);
                  updateProfile({ paymentMethod: pm });
                }}
                style={[styles.payChip, active && styles.payChipActive]}
              >
                <Text
                  style={[styles.payText, active && styles.payTextActive]}
                  numberOfLines={1}
                >
                  {pm}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SwipeDownSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    paddingTop: 48,
  },
  emptyScroll: {
    paddingBottom: 28,
  },
  historySection: {
    paddingHorizontal: 14,
    marginTop: 8,
  },
  historyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  historyTop: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  historyItems: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  historyTotal: {
    fontSize: 13.5,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  reorderBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 7,
    borderRadius: 10,
  },
  reorderText: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  bookingNote: {
    marginTop: 10,
    alignItems: "center",
    gap: 6,
    backgroundColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bookingNoteText: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: FONTS.bold,
    color: COLORS.navy,
    textAlign: RTL_TEXT_ALIGN,
  },
  historyLinkBtn: {
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#e0f2fe",
    borderRadius: 12,
    paddingVertical: 10,
  },
  historyLinkText: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: "#0284c7",
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 17,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  emptyDesc: {
    marginTop: 6,
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: "center",
    marginBottom: 18,
  },
  browseBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  browseBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.bold,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 24,
  },
  itemCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  itemTop: {
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  thumb: {
    width: 62,
    height: 62,
    borderRadius: 10,
    backgroundColor: "#f1f5f9",
  },
  itemInfo: {
    flex: 1,
    alignItems: "flex-start",
  },
  itemTitle: {
    fontSize: 14.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    width: "100%",
  },
  itemPrice: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    marginTop: 2,
  },
  metaRow: {
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  cookTag: {
    fontSize: 11.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.navy,
  },
  noteTag: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
  },
  qtyBar: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 12,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    fontSize: 14,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  lineTotal: {
    fontSize: 15,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    marginBottom: 10,
  },
  modeRow: {
    gap: 8,
    marginBottom: 10,
  },
  modeBtn: {
    flex: 1,
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
  },
  modeBtnActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  modeText: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  modeTextActive: {
    color: "#ffffff",
  },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.text,
    marginBottom: 8,
  },
  payRow: {
    gap: 8,
    marginTop: 4,
  },
  payChip: {
    flex: 1,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
  },
  payChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  payText: {
    fontSize: 11,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  payTextActive: {
    color: COLORS.primary,
  },
  summaryCard: {
    backgroundColor: COLORS.amberLight,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  summaryRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  summaryTotalRow: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#fde68a",
    marginBottom: 6,
  },
  summarySubLabel: {
    fontSize: 12.5,
    fontFamily: FONTS.semiBold,
    color: "#78350f",
  },
  summarySubVal: {
    fontSize: 13,
    fontFamily: FONTS.bold,
    color: "#78350f",
  },
  summaryLabel: {
    fontSize: 14,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  summaryValue: {
    fontSize: 18,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  summaryNote: {
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    color: "#92400e",
    textAlign: RTL_TEXT_ALIGN,
    lineHeight: 18,
  },
  bottomBar: {
    padding: 14,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  waBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.emerald,
    paddingVertical: 14,
    borderRadius: 14,
  },
  waBtnText: {
    color: "#ffffff",
    fontSize: 14.5,
    fontFamily: FONTS.black,
  },
  callBtn: {
    width: 52,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  deliverySummaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    marginBottom: 10,
  },
  deliverySummaryTop: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  deliveryModeBadge: {
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  deliveryModeTitle: {
    fontSize: 13.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  payBadge: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  payBadgeText: {
    fontSize: 10.5,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  editDetailsBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#fed7aa",
  },
  editDetailsText: {
    fontSize: 11.5,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  deliveryAddressText: {
    marginTop: 6,
    fontSize: 12.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  deliveryAddressPrompt: {
    marginTop: 6,
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.danger,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  deliveryMetaLine: {
    marginTop: 4,
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  saveDetailsBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  saveDetailsBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.black,
  },
  sentSheetBody: {
    alignItems: "center",
    paddingVertical: 6,
  },
  sentIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.emeraldLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  sentOrderTitle: {
    fontSize: 17,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  sentOrderTotal: {
    marginTop: 4,
    fontSize: 14,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  sentOrderHint: {
    marginTop: 6,
    marginBottom: 16,
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 19,
  },
  sentPrimaryBtn: {
    width: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginBottom: 8,
  },
  sentPrimaryBtnText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontFamily: FONTS.black,
  },
  sentSecondaryBtn: {
    width: "100%",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  sentSecondaryBtnText: {
    color: COLORS.text,
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
  cardActionsCol: {
    alignItems: "center",
    gap: 8,
  },
  itemEditBtn: {
    alignItems: "center",
    gap: 3,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: "#fed7aa",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  itemEditText: {
    fontSize: 11,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  bulkTotalBox: {
    marginTop: 10,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: "#fed7aa",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  bulkTotalRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  bulkTotalLabel: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  bulkTotalVal: {
    fontSize: 14,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  bulkTotalSub: {
    marginTop: 2,
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
});
