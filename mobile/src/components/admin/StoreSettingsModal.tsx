import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { COLORS, FONTS, rtlInputStyle, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { fetchTelegramConfig, runTelegramAction } from "@/services/api";
import type { PosterSettings, TelegramConfig } from "@/types";

interface StoreSettingsModalProps {
  visible: boolean;
  posterSettings: PosterSettings;
  onClose: () => void;
  onSave: (settings: PosterSettings) => void;
  onResetDefaults: () => void;
}

export function StoreSettingsModal({
  visible,
  posterSettings,
  onClose,
  onSave,
  onResetDefaults,
}: StoreSettingsModalProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState<PosterSettings>(posterSettings);
  const [tgLoading, setTgLoading] = useState(false);
  const [tgConfig, setTgConfig] = useState<TelegramConfig | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (visible) {
      setForm(posterSettings);
      fetchTelegramConfig()
        .then(setTgConfig)
        .catch(() => setTgConfig(null));
    }
  }, [visible, posterSettings]);

  async function handleSendTelegramMenu() {
    setTgLoading(true);
    try {
      const res = await runTelegramAction({ action: "sendTestMenu" });
      showToast(res.message);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "تعذر إرسال المنيو عبر تليجرام."
      );
    } finally {
      setTgLoading(false);
    }
  }

  return (
    <>
      <SwipeDownSheet
        visible={visible}
        onClose={onClose}
        title="إعدادات المحل والبوستر"
        footer={
          <Pressable
            onPress={() => {
              onSave(form);
              onClose();
            }}
            style={[styles.saveBtn, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="checkmark" size={18} color="#ffffff" />
            <Text style={styles.saveText}>حفظ الإعدادات</Text>
          </Pressable>
        }
      >
        <View style={styles.sectionCard}>
            <View style={[styles.sectionHead, { flexDirection: rtlRow() }]}>
              <Ionicons name="call-outline" size={18} color={COLORS.primary} />
              <Text style={styles.sectionTitle}>بيانات التواصل والعنوان</Text>
            </View>

            <Text style={styles.label}>رقم الهاتف 1 (واتساب / فودافون كاش)</Text>
            <TextInput
              value={form.phone1}
              onChangeText={(v) => setForm((p) => ({ ...p, phone1: v }))}
              style={[styles.input, rtlInputStyle]}
            />

            <Text style={styles.label}>رقم الهاتف 2 (أورانج كاش)</Text>
            <TextInput
              value={form.phone2}
              onChangeText={(v) => setForm((p) => ({ ...p, phone2: v }))}
              style={[styles.input, rtlInputStyle]}
            />

            <Text style={styles.label}>العنوان</Text>
            <TextInput
              value={form.address}
              onChangeText={(v) => setForm((p) => ({ ...p, address: v }))}
              multiline
              style={[styles.input, rtlInputStyle, { minHeight: 64 }]}
            />
          </View>

          <View style={styles.sectionCard}>
            <View style={[styles.sectionHead, { flexDirection: rtlRow() }]}>
              <Ionicons
                name="document-text-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.sectionTitle}>ملاحظات المنيو والبوستر</Text>
            </View>

            <Text style={styles.label}>شريط الطلب</Text>
            <TextInput
              value={form.order_banner}
              onChangeText={(v) => setForm((p) => ({ ...p, order_banner: v }))}
              style={[styles.input, rtlInputStyle]}
            />

            <Text style={styles.label}>ملاحظة التسوية</Text>
            <TextInput
              value={form.cooking_note}
              onChangeText={(v) => setForm((p) => ({ ...p, cooking_note: v }))}
              style={[styles.input, rtlInputStyle]}
            />

            <Text style={styles.label}>ملاحظة أسفل المنيو</Text>
            <TextInput
              value={form.footer_note}
              onChangeText={(v) => setForm((p) => ({ ...p, footer_note: v }))}
              style={[styles.input, rtlInputStyle]}
            />
          </View>

          <View style={styles.sectionCard}>
            <View style={[styles.sectionHead, { flexDirection: rtlRow() }]}>
              <Ionicons name="paper-plane-outline" size={18} color="#0284c7" />
              <Text style={styles.sectionTitle}>بوت تليجرام</Text>
              {tgConfig && (
                <View
                  style={[
                    styles.tgBadge,
                    {
                      backgroundColor: tgConfig.hasToken
                        ? COLORS.emeraldLight
                        : COLORS.dangerLight,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontFamily: FONTS.bold,
                      color: tgConfig.hasToken ? COLORS.emerald : COLORS.danger,
                    }}
                  >
                    {tgConfig.hasToken ? "متصل" : "غير مضبوط"}
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              onPress={handleSendTelegramMenu}
              disabled={tgLoading}
              style={[styles.tgBtn, { flexDirection: rtlRow() }]}
            >
              {tgLoading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="paper-plane" size={18} color="#ffffff" />
                  <Text style={styles.tgBtnText}>
                    إرسال صورة المنيو لبوت تليجرام
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={() => setConfirmReset(true)}
            style={[styles.resetBtn, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="refresh" size={18} color={COLORS.danger} />
            <Text style={styles.resetText}>استعادة القائمة الافتراضية</Text>
          </Pressable>
      </SwipeDownSheet>

      <ConfirmModal
        visible={confirmReset}
        title="استعادة القائمة الافتراضية"
        message="هل أنت متأكد من استعادة جميع الأصناف والأسعار وبيانات البوستر الافتراضية؟"
        confirmLabel="استعادة"
        tone="danger"
        onConfirm={() => {
          setConfirmReset(false);
          onResetDefaults();
          onClose();
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 16, fontFamily: FONTS.black, color: COLORS.text },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: { padding: 16, paddingBottom: 32 },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  sectionHead: {
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  tgBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  label: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    marginBottom: 5,
  },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    marginBottom: 10,
  },
  tgBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0284c7",
    paddingVertical: 12,
    borderRadius: 12,
  },
  tgBtnText: { color: "#ffffff", fontSize: 13.5, fontFamily: FONTS.bold },
  resetBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: "#fecaca",
    paddingVertical: 12,
    borderRadius: 12,
  },
  resetText: { color: COLORS.danger, fontSize: 13.5, fontFamily: FONTS.bold },
  footer: {
    padding: 16,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  saveText: { color: "#ffffff", fontSize: 15, fontFamily: FONTS.black },
});
