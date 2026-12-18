import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import { Image } from "expo-image";
import * as Sharing from "expo-sharing";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import {
  fetchPosterImageBlob,
  getPosterEndpointUrl,
  getStoredToken,
} from "@/services/api";
import type {
  CookingService,
  MenuItem,
  PosterSettings,
  PosterTheme,
} from "@/types";
import { formatWhatsAppMenuText } from "@/utils/arabic";

interface PosterExportModalProps {
  visible: boolean;
  items: MenuItem[];
  cookingServices: CookingService[];
  posterSettings: PosterSettings;
  isDirty: boolean;
  saving?: boolean;
  onSaveNow: () => void;
  onClose: () => void;
}

export function PosterExportModal({
  visible,
  items,
  cookingServices,
  posterSettings,
  isDirty,
  saving = false,
  onSaveNow,
  onClose,
}: PosterExportModalProps) {
  const { showToast } = useToast();

  const [theme, setTheme] = useState<PosterTheme>("ocean");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const webBlobRef = useRef<Blob | null>(null);
  const webObjectUrlRef = useRef<string | null>(null);

  const cleanupWebUrl = useCallback(() => {
    if (webObjectUrlRef.current && Platform.OS === "web") {
      URL.revokeObjectURL(webObjectUrlRef.current);
      webObjectUrlRef.current = null;
    }
    webBlobRef.current = null;
  }, []);

  const loadPoster = useCallback(
    async (selectedTheme: PosterTheme) => {
      setLoading(true);
      setErrorMsg(null);
      cleanupWebUrl();
      setPreviewUri(null);

      try {
        if (Platform.OS === "web") {
          const blob = await fetchPosterImageBlob(selectedTheme);
          webBlobRef.current = blob;
          const objUrl = URL.createObjectURL(blob);
          webObjectUrlRef.current = objUrl;
          setPreviewUri(objUrl);
        } else {
          const token = await getStoredToken();
          if (!token) {
            throw new Error("يرجى تسجيل الدخول أولاً.");
          }
          const url = getPosterEndpointUrl(selectedTheme);
          const dateStr = new Date().toISOString().slice(0, 10);
          const dest = `${FileSystem.cacheDirectory}menu-asmak-abu-ammar-${dateStr}-${selectedTheme}.png`;
          const res = await FileSystem.downloadAsync(url, dest, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.status < 200 || res.status >= 300) {
            throw new Error(`تعذر توليد صورة المنيو (${res.status})`);
          }
          setPreviewUri(res.uri);
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "تعذر توليد صورة المنيو."
        );
      } finally {
        setLoading(false);
      }
    },
    [cleanupWebUrl]
  );

  useEffect(() => {
    if (visible) {
      loadPoster(theme);
    } else {
      cleanupWebUrl();
      setPreviewUri(null);
      setErrorMsg(null);
    }
  }, [visible, theme, loadPoster, cleanupWebUrl]);

  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `menu-asmak-abu-ammar-${dateStr}.png`;

  async function handleShareImage() {
    if (!previewUri) return;
    if (Platform.OS === "web") {
      try {
        const blob = webBlobRef.current;
        if (
          blob &&
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function"
        ) {
          const file = new File([blob], filename, { type: "image/png" });
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: "منيو أسماك أبو عمار",
            });
            return;
          }
        }
      } catch {
        // Fallback below
      }
      handleDownloadPng();
      const text = formatWhatsAppMenuText(
        items,
        cookingServices,
        posterSettings
      );
      Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`);
      showToast("تم تنزيل الصورة — أرفقها في محادثة واتساب");
      return;
    }

    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        showToast("المشاركة غير مدعومة على هذا الجهاز");
        return;
      }
      await Sharing.shareAsync(previewUri, {
        mimeType: "image/png",
        dialogTitle: "مشاركة منيو أسماك أبو عمار",
      });
    } catch {
      showToast("تعذر فتح نافذة المشاركة");
    }
  }

  async function handleDownloadPng() {
    if (!previewUri) return;
    if (Platform.OS === "web") {
      const link = document.createElement("a");
      link.download = filename;
      link.href = previewUri;
      link.click();
      showToast("تم تنزيل صورة المنيو");
      return;
    }
    await handleShareImage();
  }

  function handleShareWhatsAppText() {
    const text = formatWhatsAppMenuText(
      items,
      cookingServices,
      posterSettings
    );
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`);
  }

  async function handleCopyWhatsAppText() {
    const text = formatWhatsAppMenuText(
      items,
      cookingServices,
      posterSettings
    );
    await Clipboard.setStringAsync(text);
    showToast("تم نسخ المنيو كنص للواتساب");
  }

  return (
    <SwipeDownSheet
      visible={visible}
      onClose={onClose}
      title="تصدير ومشاركة المنيو"
    >
      {isDirty && (
            <View style={[styles.dirtyBanner, { flexDirection: rtlRow() }]}>
              <Ionicons name="warning-outline" size={18} color="#b45309" />
              <Text style={styles.dirtyText}>
                يوجد تعديلات غير محفوظة — احفظها لتظهر في الصورة
              </Text>
              <Pressable
                onPress={onSaveNow}
                disabled={saving}
                style={styles.saveNowBtn}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveNowText}>حفظ ونشر</Text>
                )}
              </Pressable>
            </View>
          )}

          <Text style={styles.sectionLabel}>تصميم البوستر</Text>
          <View style={[styles.themeRow, { flexDirection: rtlRow() }]}>
            <Pressable
              onPress={() => setTheme("ocean")}
              style={[
                styles.themePill,
                theme === "ocean" && styles.themePillActive,
              ]}
            >
              <Text
                style={[
                  styles.themeText,
                  theme === "ocean" && styles.themeTextActive,
                ]}
              >
                خلفية بحرية (Ocean)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTheme("solid")}
              style={[
                styles.themePill,
                theme === "solid" && styles.themePillActive,
              ]}
            >
              <Text
                style={[
                  styles.themeText,
                  theme === "solid" && styles.themeTextActive,
                ]}
              >
                كحلي فخم (Solid)
              </Text>
            </Pressable>
          </View>

          <View style={styles.previewCard}>
            <View style={[styles.previewHead, { flexDirection: rtlRow() }]}>
              <Text style={styles.previewTitle}>معاينة البوستر (2x Retina)</Text>
              <Pressable
                onPress={() => loadPoster(theme)}
                disabled={loading}
                style={[styles.refreshBtn, { flexDirection: rtlRow() }]}
              >
                <Ionicons name="refresh" size={14} color={COLORS.primary} />
                <Text style={styles.refreshText}>تحديث</Text>
              </Pressable>
            </View>

            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>
                  جاري تجهيز صورة المنيو عالية الدقة...
                </Text>
              </View>
            ) : errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={28}
                  color={COLORS.danger}
                />
                <Text style={styles.errorText}>{errorMsg}</Text>
                <Pressable
                  onPress={() => loadPoster(theme)}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryText}>إعادة المحاولة</Text>
                </Pressable>
              </View>
            ) : previewUri ? (
              <Image
                source={{ uri: previewUri }}
                style={styles.posterImage}
                contentFit="contain"
              />
            ) : null}
          </View>

          <View style={styles.actionsCol}>
            <Pressable
              onPress={handleShareImage}
              disabled={!previewUri || loading}
              style={[
                styles.actionBtn,
                { backgroundColor: COLORS.emerald, flexDirection: rtlRow() },
                (!previewUri || loading) && { opacity: 0.5 },
              ]}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#ffffff" />
              <Text style={styles.actionBtnText}>
                مشاركة صورة المنيو على واتساب
              </Text>
            </Pressable>

            <Pressable
              onPress={handleDownloadPng}
              disabled={!previewUri || loading}
              style={[
                styles.actionBtn,
                { backgroundColor: COLORS.primary, flexDirection: rtlRow() },
                (!previewUri || loading) && { opacity: 0.5 },
              ]}
            >
              <Ionicons name="download-outline" size={20} color="#ffffff" />
              <Text style={styles.actionBtnText}>تنزيل صورة المنيو (PNG)</Text>
            </Pressable>

            <Pressable
              onPress={handleShareWhatsAppText}
              style={[
                styles.actionBtn,
                { backgroundColor: COLORS.navy, flexDirection: rtlRow() },
              ]}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={19}
                color="#ffffff"
              />
              <Text style={styles.actionBtnText}>
                مشاركة المنيو كنص على واتساب
              </Text>
            </Pressable>

            <Pressable
              onPress={handleCopyWhatsAppText}
              style={[
                styles.actionBtn,
                styles.copyBtn,
                { flexDirection: rtlRow() },
              ]}
            >
              <Ionicons name="copy-outline" size={19} color={COLORS.text} />
              <Text style={[styles.actionBtnText, { color: COLORS.text }]}>
                نسخ المنيو كنص للواتساب
              </Text>
            </Pressable>
          </View>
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
  dirtyBanner: {
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.amberLight,
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  dirtyText: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: FONTS.bold,
    color: "#92400e",
    textAlign: RTL_TEXT_ALIGN,
  },
  saveNowBtn: {
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  saveNowText: {
    color: "#ffffff",
    fontSize: 11.5,
    fontFamily: FONTS.black,
  },
  sectionLabel: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    marginBottom: 8,
  },
  themeRow: { gap: 8, marginBottom: 14 },
  themePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: "center",
  },
  themePillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  themeText: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  themeTextActive: {
    color: "#ffffff",
  },
  previewCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  previewHead: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  previewTitle: {
    fontSize: 13,
    fontFamily: FONTS.black,
    color: COLORS.text,
  },
  refreshBtn: {
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  refreshText: {
    fontSize: 11.5,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  loadingBox: {
    height: 260,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
    borderRadius: 12,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
  },
  errorBox: {
    height: 200,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.dangerLight,
    borderRadius: 12,
    padding: 16,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.danger,
    textAlign: "center",
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 12,
    fontFamily: FONTS.bold,
  },
  posterImage: {
    width: "100%",
    height: 400,
    borderRadius: 10,
    backgroundColor: "#020b17",
  },
  actionsCol: { gap: 10 },
  actionBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  actionBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.black,
  },
  copyBtn: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});
