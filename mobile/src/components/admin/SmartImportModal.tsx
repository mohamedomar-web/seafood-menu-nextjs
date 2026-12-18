import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { parseMenuImageWithAI } from "@/services/api";
import type { ParsedMenuResult } from "@/types";

interface SmartImportModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (result: ParsedMenuResult, mode: "hide_unlisted" | "merge") => void;
}

export function SmartImportModal({
  visible,
  onClose,
  onApply,
}: SmartImportModalProps) {
  const [loading, setLoading] = useState(false);
  const [parsed, setParsed] = useState<ParsedMenuResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handlePickImage(fromCamera: boolean) {
    setErrorMsg(null);
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg("يرجى السماح بالوصول للكاميرا أو المعرض.");
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 0.85,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.85,
            base64: true,
          });

      if (result.canceled || !result.assets?.[0]?.base64) return;
      const asset = result.assets[0];
      setLoading(true);
      setParsed(null);
      const aiRes = await parseMenuImageWithAI(
        asset.base64!,
        asset.mimeType || "image/jpeg"
      );
      setParsed(aiRes);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "حدث خطأ أثناء تحليل الصورة."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SwipeDownSheet
      visible={visible}
      onClose={onClose}
      title="استيراد ذكي بالصورة (Gemini AI)"
    >
      <View style={[styles.infoCard, { flexDirection: rtlRow() }]}>
            <View style={styles.infoIcon}>
              <Ionicons name="sparkles-outline" size={20} color="#7c3aed" />
            </View>
            <Text style={styles.desc}>
              صوّر ورقة الأسعار اليومية أو اختَر صورة من المعرض، وسيقوم الذكاء
              الاصطناعي باستخراج الأصناف والأسعار والعروض تلقائياً.
            </Text>
          </View>

          {Boolean(errorMsg) && (
            <View style={[styles.errorBox, { flexDirection: rtlRow() }]}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={COLORS.danger}
              />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          <View style={[styles.btnRow, { flexDirection: rtlRow() }]}>
            <Pressable
              onPress={() => handlePickImage(true)}
              disabled={loading}
              style={[styles.pickBtn, { flexDirection: rtlRow() }]}
            >
              <Ionicons name="camera" size={20} color="#ffffff" />
              <Text style={styles.pickText}>تصوير الورقة</Text>
            </Pressable>
            <Pressable
              onPress={() => handlePickImage(false)}
              disabled={loading}
              style={[
                styles.pickBtn,
                { backgroundColor: COLORS.navy, flexDirection: rtlRow() },
              ]}
            >
              <Ionicons name="images" size={20} color="#ffffff" />
              <Text style={styles.pickText}>اختيار من المعرض</Text>
            </Pressable>
          </View>

          {loading && (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>
                جاري تحليل الصورة واستخراج الأسعار بالذكاء الاصطناعي...
              </Text>
            </View>
          )}

          {parsed && (
            <View style={styles.resultBox}>
              <View style={[styles.resultHeader, { flexDirection: rtlRow() }]}>
                <Text style={styles.resultTitle}>الأصناف المستخرجة</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>
                    {parsed.items.length} صنف
                  </Text>
                </View>
              </View>

              {parsed.items.map((it, idx) => (
                <View
                  key={idx}
                  style={[styles.itemRow, { flexDirection: rtlRow() }]}
                >
                  <Text style={styles.itemName}>{it.title}</Text>
                  <Text style={styles.itemPrice}>
                    {it.price} {it.unit || "ج.م"}
                  </Text>
                </View>
              ))}

              <View style={styles.applyCol}>
                <Pressable
                  onPress={() => {
                    onApply(parsed, "hide_unlisted");
                    onClose();
                  }}
                  style={styles.applyBtnPrimary}
                >
                  <Text style={styles.applyText}>
                    تطبيق وإخفاء الأصناف غير المذكورة
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onApply(parsed, "merge");
                    onClose();
                  }}
                  style={styles.applyBtnSecondary}
                >
                  <Text style={styles.applyText}>
                    دمج مع المنيو الحالي (إبقاء الباقي)
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
    </SwipeDownSheet>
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
  headerTitle: {
    fontSize: 16,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: { padding: 16 },
  infoCard: {
    backgroundColor: "#f5f3ff",
    borderWidth: 1,
    borderColor: "#ddd6fe",
    borderRadius: 14,
    padding: 12,
    gap: 10,
    alignItems: "center",
    marginBottom: 14,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#ede9fe",
    alignItems: "center",
    justifyContent: "center",
  },
  desc: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: FONTS.semiBold,
    color: "#4c1d95",
    textAlign: RTL_TEXT_ALIGN,
    lineHeight: 19,
  },
  errorBox: {
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    textAlign: RTL_TEXT_ALIGN,
  },
  btnRow: { gap: 10, marginBottom: 16 },
  pickBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
  },
  pickText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontFamily: FONTS.bold,
  },
  loadingBox: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  resultBox: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resultHeader: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  resultTitle: {
    fontSize: 14.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  countBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  countText: {
    fontSize: 11.5,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  itemRow: {
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  itemName: {
    flex: 1,
    fontSize: 13,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  itemPrice: {
    fontSize: 13,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  applyCol: {
    gap: 8,
    marginTop: 14,
  },
  applyBtnPrimary: {
    backgroundColor: COLORS.emerald,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  applyBtnSecondary: {
    backgroundColor: COLORS.navy,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  applyText: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
});
