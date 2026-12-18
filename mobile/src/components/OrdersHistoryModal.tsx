import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { DEFAULT_POSTER_SETTINGS } from "@/constants/catalog";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useCart } from "@/context/CartContext";
import {
  useOrdersHistory,
  type PastOrder,
} from "@/context/OrdersHistoryContext";
import { useStorefront } from "@/context/StorefrontContext";
import { useToast } from "@/context/ToastContext";
import {
  formatOrderFollowUpWhatsAppMessage,
  openWhatsApp,
} from "@/utils/contact";

interface OrdersHistoryModalProps {
  visible: boolean;
  onClose: () => void;
}

function formatOrderDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
  } catch {
    return "";
  }
}

export function OrdersHistoryModal({
  visible,
  onClose,
}: OrdersHistoryModalProps) {
  const { orders, deleteOrder, clearOrders } = useOrdersHistory();
  const { addItem } = useCart();
  const { data } = useStorefront();
  const { showToast } = useToast();
  const [confirmClear, setConfirmClear] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<PastOrder | null>(null);

  const phone1 = data?.posterSettings?.phone1 || DEFAULT_POSTER_SETTINGS.phone1;

  function handleReorder(order: PastOrder) {
    const liveMap = new Map((data?.items || []).map((it) => [it.id, it]));
    let addedCount = 0;
    let skippedCount = 0;

    for (const entry of order.items) {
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

    showToast(
      skippedCount > 0
        ? `تمت إضافة ${addedCount} صنف بأسعار اليوم (تخطي ${skippedCount} غير متاح)`
        : "تمت إعادة إضافة الطلب للسلة بأسعار اليوم"
    );
    onClose();
    router.push("/cart");
  }

  function handleFollowUp(order: PastOrder) {
    const summary = order.items
      .map((i) => `• ${i.item.title} × ${i.quantity}`)
      .join("\n");
    openWhatsApp(
      phone1,
      formatOrderFollowUpWhatsAppMessage(order.orderNumber, summary)
    );
  }

  return (
    <>
      <SwipeDownSheet
        visible={visible}
        onClose={onClose}
        title="سجل طلباتي"
      >
        {orders.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="receipt-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>لا توجد طلبات مسجلة بعد</Text>
            <Text style={styles.emptyDesc}>
              أي طلب ترسله عبر واتساب سيُحفظ هنا تلقائياً لإعادة طلبه بضغطة واحدة
              أو المتابعة عبر واتساب.
            </Text>
          </View>
        ) : (
          <>
            {orders.map((order) => (
              <View key={order.id} style={styles.card}>
                <View style={[styles.cardHead, { flexDirection: rtlRow() }]}>
                  <View>
                    <Text style={styles.orderNum}>
                      طلب {order.orderNumber}
                    </Text>
                    <Text style={styles.orderDate}>
                      {formatOrderDate(order.createdAt)} ·{" "}
                      {order.mode === "delivery"
                        ? "توصيل للمنزل"
                        : "استلام من المحل"}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => setOrderToDelete(order)}
                    hitSlop={8}
                    style={styles.deleteOneBtn}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color="#94a3b8"
                    />
                  </Pressable>
                </View>

                {(Boolean(order.paymentMethod) || Boolean(order.address)) && (
                  <Text style={styles.orderMetaText} numberOfLines={1}>
                    {[order.paymentMethod, order.address]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                )}

                  <View style={styles.itemsList}>
                    {order.items.map((it, idx) => (
                      <Text key={idx} style={styles.itemLine}>
                        • {it.item.title} × {it.quantity}
                        {it.cookingService ? ` (${it.cookingService})` : ""}
                      </Text>
                    ))}
                  </View>

                  <View style={[styles.totalRow, { flexDirection: rtlRow() }]}>
                    <Text style={styles.totalLabel}>الإجمالي التقديري:</Text>
                    <Text style={styles.totalVal}>
                      {order.estimatedGrandTotal.toFixed(0)} ج.م
                    </Text>
                  </View>

                  <View style={[styles.actionsRow, { flexDirection: rtlRow() }]}>
                    <Pressable
                      onPress={() => handleReorder(order)}
                      style={[styles.reorderBtn, { flexDirection: rtlRow() }]}
                    >
                      <Ionicons
                        name="refresh"
                        size={16}
                        color="#ffffff"
                      />
                      <Text style={styles.reorderText}>أعد الطلب</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleFollowUp(order)}
                      style={[styles.waBtn, { flexDirection: rtlRow() }]}
                    >
                      <Ionicons
                        name="logo-whatsapp"
                        size={16}
                        color="#ffffff"
                      />
                      <Text style={styles.waText}>متابعة واتساب</Text>
                    </Pressable>
                  </View>
                </View>
              ))}

            <Pressable
              onPress={() => setConfirmClear(true)}
              style={[styles.clearBtn, { flexDirection: rtlRow() }]}
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
              <Text style={styles.clearText}>مسح سجل الطلبات</Text>
            </Pressable>
          </>
        )}
      </SwipeDownSheet>

      <ConfirmModal
        visible={Boolean(orderToDelete)}
        title="حذف الطلب"
        message={`هل تريد حذف طلب ${orderToDelete?.orderNumber || ""} من السجل؟`}
        confirmLabel="حذف"
        tone="danger"
        onConfirm={() => {
          if (orderToDelete) {
            deleteOrder(orderToDelete.id);
            showToast("تم حذف الطلب من السجل");
          }
          setOrderToDelete(null);
        }}
        onCancel={() => setOrderToDelete(null)}
      />

      <ConfirmModal
        visible={confirmClear}
        title="مسح سجل الطلبات"
        message="هل تريد مسح جميع الطلبات السابقة من هذا الجهاز؟"
        confirmLabel="مسح"
        tone="danger"
        onConfirm={() => {
          clearOrders();
          setConfirmClear(false);
          showToast("تم مسح سجل الطلبات");
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    alignItems: "center",
    paddingVertical: 36,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 16,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  emptyDesc: {
    marginTop: 6,
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  deleteOneBtn: {
    padding: 4,
  },
  orderMetaText: {
    marginTop: 6,
    fontSize: 11,
    fontFamily: FONTS.semiBold,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  cardHead: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  orderNum: {
    fontSize: 15,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  orderDate: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusSent: { backgroundColor: COLORS.primaryLight },
  statusConfirmed: { backgroundColor: "#e0f2fe" },
  statusDelivered: { backgroundColor: COLORS.emeraldLight },
  statusText: { fontSize: 11, fontFamily: FONTS.bold },
  stepperRow: {
    gap: 6,
    marginBottom: 10,
  },
  stepPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepPillDone: {
    backgroundColor: COLORS.emeraldLight,
    borderColor: "#a7f3d0",
  },
  stepLabel: {
    fontSize: 10.5,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  stepLabelDone: {
    color: COLORS.emerald,
  },
  itemsList: {
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    gap: 3,
  },
  itemLine: {
    fontSize: 12,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  totalRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  totalLabel: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  totalVal: {
    fontSize: 15,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  actionsRow: { gap: 8 },
  reorderBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: 10,
  },
  reorderText: { color: "#ffffff", fontSize: 12.5, fontFamily: FONTS.bold },
  waBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.emerald,
    paddingVertical: 10,
    borderRadius: 10,
  },
  waText: { color: "#ffffff", fontSize: 12.5, fontFamily: FONTS.bold },
  clearBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: "#fecaca",
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 4,
  },
  clearText: {
    color: COLORS.danger,
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
});
