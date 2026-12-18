import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { CachedImage } from "@/components/CachedImage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { COLORS, FONTS, rtlInputStyle, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useOrdersHistory } from "@/context/OrdersHistoryContext";
import { useToast } from "@/context/ToastContext";
import { API_BASE_URL } from "@/services/api";
import type { CookingService, MenuItem } from "@/types";
import { parseNumericPrice, resolveRemoteImageUrl } from "@/utils/arabic";
import {
  formatSingleItemWhatsAppMessage,
  openWhatsApp,
} from "@/utils/contact";
import {
  getRelevantCookingServices,
  isWeightBasedUnit,
  parseCookingPrice,
} from "@/utils/cooking";

interface ItemDetailModalProps {
  item: MenuItem | null;
  cookingServices: CookingService[];
  phone1: string;
  onClose: () => void;
  onAddToCart: (
    item: MenuItem,
    options: {
      quantity: number;
      cookingService?: string;
      cookingPrice?: string;
      notes?: string;
    }
  ) => void;
  initialValues?: {
    quantity: number;
    cookingService?: string;
    cookingPrice?: string;
    notes?: string;
  };
  onSaveEdit?: (options: {
    quantity: number;
    cookingService?: string;
    cookingPrice?: string;
    notes?: string;
  }) => void;
  submitLabel?: string;
}

const WEIGHT_PRESETS = [
  { label: "نصف كيلو", value: 0.5 },
  { label: "1 كيلو", value: 1 },
  { label: "1.5 كيلو", value: 1.5 },
  { label: "2 كيلو", value: 2 },
  { label: "3 كيلو", value: 3 },
  { label: "5 كيلو", value: 5 },
];

const COUNT_PRESETS = [
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4", value: 4 },
];

export function ItemDetailModal({
  item,
  cookingServices,
  phone1,
  onClose,
  onAddToCart,
  initialValues,
  onSaveEdit,
  submitLabel,
}: ItemDetailModalProps) {
  const { showToast } = useToast();
  const { profile, recordOrder } = useOrdersHistory();
  const [quantity, setQuantity] = useState(1);
  const [selectedCooking, setSelectedCooking] = useState<string>("");
  const [selectedCookingPrice, setSelectedCookingPrice] = useState<string>("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (item) {
      setQuantity(initialValues?.quantity ?? 1);
      setSelectedCooking(initialValues?.cookingService ?? "");
      setSelectedCookingPrice(initialValues?.cookingPrice ?? "");
      setNotes(initialValues?.notes ?? "");
    }
  }, [item, initialValues]);

  const relevantCooking = useMemo(
    () => (item ? getRelevantCookingServices(item, cookingServices) : []),
    [item, cookingServices]
  );

  if (!item) return null;

  const imageUrl = resolveRemoteImageUrl(item.image, API_BASE_URL);
  const isWeight = isWeightBasedUnit(item.unit);
  const presets = isWeight ? WEIGHT_PRESETS : COUNT_PRESETS;
  const stepDelta = isWeight ? 0.5 : 1;

  const basePrice = parseNumericPrice(item.price);
  const fishTotal = basePrice !== null ? basePrice * quantity : null;
  const cookFee = selectedCooking
    ? parseCookingPrice(selectedCookingPrice)
    : 0;
  const cookTotal = selectedCooking
    ? cookFee !== null
      ? cookFee * quantity
      : null
    : 0;
  const liveTotal =
    fishTotal !== null && cookTotal !== null ? fishTotal + cookTotal : null;

  return (
    <SwipeDownSheet
      visible={Boolean(item)}
      onClose={onClose}
      title={item.title}
      maxHeight="90%"
      footer={
        onSaveEdit ? (
          <Pressable
            onPress={() => {
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              ).catch(() => {});
              onSaveEdit({
                quantity,
                cookingService: selectedCooking || undefined,
                cookingPrice: selectedCookingPrice || undefined,
                notes: notes || undefined,
              });
              showToast("تم تحديث الصنف في السلة");
              onClose();
            }}
            style={[styles.cartBtn, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="checkmark-circle" size={18} color="#ffffff" />
            <Text style={styles.cartBtnText}>
              {submitLabel || "حفظ التعديلات"}
              {liveTotal !== null
                ? ` · ${liveTotal.toFixed(0)} ج.م`
                : fishTotal !== null
                  ? ` · ${fishTotal.toFixed(0)} ج.م + التسوية`
                  : ""}
            </Text>
          </Pressable>
        ) : (
        <View style={[styles.actions, { flexDirection: rtlRow() }]}>
          <Pressable
            onPress={() => {
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              ).catch(() => {});
              onAddToCart(item, {
                quantity,
                cookingService: selectedCooking || undefined,
                cookingPrice: selectedCookingPrice || undefined,
                notes: notes || undefined,
              });
              showToast(`تمت إضافة "${item.title}" إلى السلة`);
              onClose();
            }}
            style={[styles.cartBtn, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="cart" size={18} color="#ffffff" />
            <Text style={styles.cartBtnText}>
              {liveTotal !== null
                ? `أضف إلى السلة · ${liveTotal.toFixed(0)} ج.م`
                : "أضف إلى السلة"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              const created = recordOrder({
                items: [
                  {
                    cartKey: `${item.id}::${selectedCooking || ""}::${notes.trim()}`,
                    item,
                    quantity,
                    cookingService: selectedCooking || undefined,
                    cookingPrice: selectedCookingPrice || undefined,
                    notes: notes.trim() || undefined,
                  },
                ],
                estimatedGrandTotal: liveTotal ?? 0,
                mode: profile.mode,
                address:
                  profile.mode === "delivery"
                    ? profile.address || undefined
                    : undefined,
                paymentMethod: profile.paymentMethod,
              });
              const msg = formatSingleItemWhatsAppMessage(item, {
                orderNumber: created.orderNumber,
                quantity,
                cookingService: selectedCooking || undefined,
                cookingPrice: selectedCookingPrice || undefined,
                notes: notes || undefined,
              });
              openWhatsApp(phone1, msg);
            }}
            style={[styles.waBtn, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="logo-whatsapp" size={18} color="#ffffff" />
            <Text style={styles.waBtnText}>واتساب</Text>
          </Pressable>
        </View>
        )
      }
    >
      <CachedImage
        uri={imageUrl}
        style={styles.heroImage}
        contentFit="cover"
      />

      <View style={[styles.priceRow, { flexDirection: rtlRow() }]}>
        <Text style={styles.price}>{item.price}</Text>
        <Text style={styles.unit}> {item.unit || "ج.م / كيلو"}</Text>
        {Boolean(item.oldPrice) && (
          <Text style={styles.oldPrice}> {item.oldPrice} ج.م</Text>
        )}
      </View>

      {Boolean(item.desc) && <Text style={styles.desc}>{item.desc}</Text>}

      <Text style={styles.sectionLabel}>الكمية / الوزن</Text>
      <View style={[styles.presetsRow, { flexDirection: rtlRow() }]}>
        {presets.map((p) => {
          const active = quantity === p.value;
          return (
            <Pressable
              key={p.value}
              onPress={() => setQuantity(p.value)}
              style={[styles.qtyChip, active && styles.qtyChipActive]}
            >
              <Text
                style={[
                  styles.qtyChipText,
                  active && styles.qtyChipTextActive,
                ]}
              >
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.stepperBar, { flexDirection: rtlRow() }]}>
        <Pressable
          onPress={() =>
            setQuantity((prev) => Number((prev + stepDelta).toFixed(2)))
          }
          style={styles.stepBtn}
        >
          <Ionicons name="add" size={18} color={COLORS.text} />
        </Pressable>
        <Text style={styles.stepVal}>
          {quantity} {isWeight ? "كيلو" : "قطعة"}
        </Text>
        <Pressable
          onPress={() =>
            setQuantity((prev) =>
              Math.max(stepDelta, Number((prev - stepDelta).toFixed(2)))
            )
          }
          style={styles.stepBtn}
        >
          <Ionicons name="remove" size={18} color={COLORS.text} />
        </Pressable>
      </View>

      {relevantCooking.length > 0 && (
        <>
          <Text style={styles.sectionLabel}>طريقة التسوية (اختياري)</Text>
          <View style={[styles.cookingWrap, { flexDirection: rtlRow() }]}>
            <Pressable
              onPress={() => {
                setSelectedCooking("");
                setSelectedCookingPrice("");
              }}
              style={[
                styles.cookChip,
                !selectedCooking && styles.cookChipActive,
              ]}
            >
              <Text
                style={[
                  styles.cookChipText,
                  !selectedCooking && styles.cookChipTextActive,
                ]}
              >
                بدون تسوية (نيء)
              </Text>
            </Pressable>
            {relevantCooking.map((srv, idx) => {
              const active = selectedCooking === srv.title;
              return (
                <Pressable
                  key={srv.id ?? idx}
                  onPress={() => {
                    setSelectedCooking(srv.title);
                    setSelectedCookingPrice(srv.price);
                  }}
                  style={[styles.cookChip, active && styles.cookChipActive]}
                >
                  <Text
                    style={[
                      styles.cookChipText,
                      active && styles.cookChipTextActive,
                    ]}
                  >
                    {srv.title} ({srv.price})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      <Text style={styles.sectionLabel}>ملاحظات إضافية (اختياري)</Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="مثال: تنظيف سنجاري، شوي وسط، بدون شطة"
        placeholderTextColor="#94a3b8"
        style={[styles.input, rtlInputStyle]}
      />
    </SwipeDownSheet>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
    paddingBottom: 20,
    paddingTop: 10,
  },
  handleBar: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#cbd5e1",
    alignSelf: "center",
    marginBottom: 8,
  },
  sheetHeader: {
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetTitle: {
    flex: 1,
    fontSize: 17,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    padding: 18,
  },
  heroImage: {
    width: "100%",
    height: 190,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    marginBottom: 14,
  },
  priceRow: {
    alignItems: "baseline",
    gap: 4,
    marginBottom: 6,
  },
  price: {
    fontSize: 22,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  unit: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.textMuted,
  },
  oldPrice: {
    fontSize: 13,
    color: "#94a3b8",
    textDecorationLine: "line-through",
    fontFamily: FONTS.regular,
  },
  desc: {
    fontSize: 13.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    lineHeight: 20,
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 13.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    marginBottom: 8,
  },
  presetsRow: {
    gap: 8,
    marginBottom: 10,
    flexWrap: "wrap",
  },
  qtyChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#f8fafc",
  },
  qtyChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  qtyChipText: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  qtyChipTextActive: {
    color: "#ffffff",
  },
  stepperBar: {
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 16,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    fontSize: 14.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  cookingWrap: {
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  cookChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#f8fafc",
  },
  cookChipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  cookChipText: {
    fontSize: 12,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
  },
  cookChipTextActive: {
    color: "#ffffff",
  },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  actions: {
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cartBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 14,
  },
  cartBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.black,
  },
  waBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
  },
  waBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.bold,
  },
});
