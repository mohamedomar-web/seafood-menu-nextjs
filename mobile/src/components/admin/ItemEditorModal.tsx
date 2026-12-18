import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { CachedImage } from "@/components/CachedImage";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { ToggleSwitch } from "@/components/ToggleSwitch";
import {
  ADMIN_CATEGORY_OPTIONS,
  SMART_IMAGE_CATALOG,
} from "@/constants/catalog";
import { COLORS, FONTS, rtlInputStyle, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import {
  API_BASE_URL,
  uploadAdminImage,
} from "@/services/api";
import type { MenuCategory, MenuItem } from "@/types";
import { resolveRemoteImageUrl } from "@/utils/arabic";
import { optimizeImageBeforeUpload } from "@/utils/imageOptimize";

interface ItemEditorModalProps {
  visible: boolean;
  item: MenuItem | null;
  onClose: () => void;
  onSave: (item: MenuItem, isNew: boolean) => void;
}

export function ItemEditorModal({
  visible,
  item,
  onClose,
  onSave,
}: ItemEditorModalProps) {
  const { showToast } = useToast();
  const isNew = !item;

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [unit, setUnit] = useState("ج.م / كيلو");
  const [category, setCategory] = useState<MenuCategory>("fish");
  const [badge, setBadge] = useState("");
  const [desc, setDesc] = useState("");
  const [image, setImage] = useState("tilapia.webp");
  const [available, setAvailable] = useState(true);

  const [imgTab, setImgTab] = useState<"catalog" | "upload">("catalog");
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setErrorMsg(null);
      if (item) {
        setTitle(item.title);
        setPrice(item.price);
        setOldPrice(item.oldPrice);
        setUnit(item.unit || "ج.م / كيلو");
        setCategory(item.category);
        setBadge(item.badge);
        setDesc(item.desc);
        setImage(item.image || "tilapia.webp");
        setAvailable(item.available);
      } else {
        setTitle("");
        setPrice("");
        setOldPrice("");
        setUnit("ج.م / كيلو");
        setCategory("fish");
        setBadge("");
        setDesc("");
        setImage("tilapia.webp");
        setAvailable(true);
      }
      setImgTab("catalog");
    }
  }, [visible, item]);

  async function handlePickAndUpload(fromCamera: boolean) {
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
            quality: 0.8,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
          });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setUploading(true);
      const optimized = await optimizeImageBeforeUpload({
        uri: asset.uri,
        mimeType: asset.mimeType || "image/jpeg",
        fileName: asset.fileName || `item-${Date.now()}.jpg`,
        width: asset.width,
      });
      const uploaded = await uploadAdminImage(
        optimized.uri,
        optimized.mimeType,
        optimized.fileName,
        optimized.blob
      );
      setImage(uploaded.url);
      showToast("تم رفع الصورة بنجاح");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "تعذر رفع الصورة.");
    } finally {
      setUploading(false);
    }
  }

  function handleSave() {
    if (!title.trim()) {
      setErrorMsg("يرجى إدخال اسم الصنف.");
      return;
    }
    if (!price.trim()) {
      setErrorMsg("يرجى إدخال السعر.");
      return;
    }
    const saved: MenuItem = {
      id: item?.id || `item_${Date.now()}`,
      title: title.trim(),
      price: price.trim(),
      oldPrice: oldPrice.trim(),
      unit: unit.trim() || "ج.م / كيلو",
      category,
      badge: badge.trim(),
      desc: desc.trim(),
      image: image.trim() || "tilapia.webp",
      available,
    };
    onSave(saved, isNew);
    onClose();
  }

  return (
    <SwipeDownSheet
      visible={visible}
      onClose={onClose}
      title={isNew ? "إضافة صنف جديد" : `تعديل: ${item?.title}`}
      footer={
        <Pressable
          onPress={handleSave}
          style={[styles.saveBtn, { flexDirection: rtlRow() }]}
        >
          <Ionicons name="checkmark" size={18} color="#ffffff" />
          <Text style={styles.saveBtnText}>حفظ الصنف</Text>
        </Pressable>
      }
    >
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

          <Text style={styles.label}>اسم الصنف *</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="مثال: بلطي كبير وسمين"
            placeholderTextColor="#94a3b8"
            style={[styles.input, rtlInputStyle]}
          />

          <View style={[styles.twoCol, { flexDirection: rtlRow() }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>السعر *</Text>
              <TextInput
                value={price}
                onChangeText={setPrice}
                placeholder="90"
                placeholderTextColor="#94a3b8"
                style={[styles.input, rtlInputStyle]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>السعر القديم (للخصم)</Text>
              <TextInput
                value={oldPrice}
                onChangeText={setOldPrice}
                placeholder="اختياري"
                placeholderTextColor="#94a3b8"
                style={[styles.input, rtlInputStyle]}
              />
            </View>
          </View>

          <View style={[styles.twoCol, { flexDirection: rtlRow() }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>الوحدة</Text>
              <TextInput
                value={unit}
                onChangeText={setUnit}
                placeholder="ج.م / كيلو"
                placeholderTextColor="#94a3b8"
                style={[styles.input, rtlInputStyle]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>الشارة (Badge)</Text>
              <TextInput
                value={badge}
                onChangeText={setBadge}
                placeholder="الأكثر طلباً"
                placeholderTextColor="#94a3b8"
                style={[styles.input, rtlInputStyle]}
              />
            </View>
          </View>

          <Text style={styles.label}>القسم</Text>
          <View style={[styles.catWrap, { flexDirection: rtlRow() }]}>
            {ADMIN_CATEGORY_OPTIONS.map((opt) => {
              const active = category === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setCategory(opt.value)}
                  style={[styles.catChip, active && styles.catChipActive]}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      active && styles.catChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>الوصف</Text>
          <TextInput
            value={desc}
            onChangeText={setDesc}
            placeholder="وصف مختصر للصنف"
            placeholderTextColor="#94a3b8"
            multiline
            numberOfLines={3}
            style={[
              styles.input,
              rtlInputStyle,
              { minHeight: 70, textAlignVertical: "top" },
            ]}
          />

          <View style={[styles.switchRow, { flexDirection: rtlRow() }]}>
            <Text style={styles.label}>متاح للعرض في المنيو</Text>
            <ToggleSwitch
              value={available}
              onValueChange={setAvailable}
              activeColor={COLORS.primary}
            />
          </View>

          <Text style={styles.label}>صورة الصنف</Text>
          <View style={[styles.previewRow, { flexDirection: rtlRow() }]}>
            <CachedImage
              uri={resolveRemoteImageUrl(image, API_BASE_URL)}
              style={styles.previewImg}
              contentFit="cover"
            />
            <View style={{ flex: 1 }}>
              <View style={[styles.imgTabs, { flexDirection: rtlRow() }]}>
                <Pressable
                  onPress={() => setImgTab("catalog")}
                  style={[
                    styles.imgTab,
                    imgTab === "catalog" && styles.imgTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.imgTabText,
                      imgTab === "catalog" && styles.imgTabTextActive,
                    ]}
                  >
                    الكتالوج
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setImgTab("upload")}
                  style={[
                    styles.imgTab,
                    imgTab === "upload" && styles.imgTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.imgTabText,
                      imgTab === "upload" && styles.imgTabTextActive,
                    ]}
                  >
                    رفع صورة
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {imgTab === "catalog" && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.catalogRow,
                { flexDirection: rtlRow() },
              ]}
            >
              {SMART_IMAGE_CATALOG.map((catItem) => {
                const selected = image === catItem.file;
                return (
                  <Pressable
                    key={catItem.file}
                    onPress={() => setImage(catItem.file)}
                    style={[
                      styles.catalogCard,
                      selected && styles.catalogCardActive,
                    ]}
                  >
                    <View style={{ position: "relative" }}>
                      <CachedImage
                        uri={resolveRemoteImageUrl(
                          catItem.file,
                          API_BASE_URL
                        )}
                        style={styles.catalogImg}
                        contentFit="cover"
                      />
                      {selected && (
                        <View style={styles.selectedCheck}>
                          <Ionicons
                            name="checkmark"
                            size={12}
                            color="#ffffff"
                          />
                        </View>
                      )}
                    </View>
                    <Text style={styles.catalogTitle} numberOfLines={1}>
                      {catItem.title}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {imgTab === "upload" && (
            <View style={[styles.uploadRow, { flexDirection: rtlRow() }]}>
              <Pressable
                onPress={() => handlePickAndUpload(true)}
                disabled={uploading}
                style={[styles.uploadBtn, { flexDirection: rtlRow() }]}
              >
                <Ionicons name="camera" size={18} color="#ffffff" />
                <Text style={styles.uploadBtnText}>الكاميرا</Text>
              </Pressable>
              <Pressable
                onPress={() => handlePickAndUpload(false)}
                disabled={uploading}
                style={[
                  styles.uploadBtn,
                  { backgroundColor: COLORS.navy, flexDirection: rtlRow() },
                ]}
              >
                <Ionicons name="images" size={18} color="#ffffff" />
                <Text style={styles.uploadBtnText}>المعرض</Text>
              </Pressable>
              {uploading && <ActivityIndicator color={COLORS.primary} />}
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
    flex: 1,
    fontSize: 16.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    marginHorizontal: 6,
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
    padding: 16,
    paddingBottom: 32,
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
  label: {
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    marginBottom: 12,
  },
  twoCol: {
    gap: 10,
  },
  catWrap: {
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  catChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catChipText: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  catChipTextActive: {
    color: "#ffffff",
  },
  switchRow: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  previewRow: {
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  previewImg: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: "#e2e8f0",
  },
  imgTabs: {
    gap: 6,
  },
  imgTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  imgTabActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  imgTabText: {
    fontSize: 11.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  imgTabTextActive: {
    color: "#ffffff",
  },
  catalogRow: {
    gap: 10,
    paddingVertical: 4,
  },
  catalogCard: {
    width: 96,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  catalogCardActive: {
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  catalogImg: {
    width: 80,
    height: 64,
    borderRadius: 8,
    marginBottom: 4,
  },
  selectedCheck: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  catalogTitle: {
    fontSize: 10,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
  },
  uploadRow: {
    gap: 10,
    alignItems: "center",
  },
  uploadBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  uploadBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
  aiBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#7c3aed",
    paddingVertical: 13,
    borderRadius: 12,
  },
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
  saveBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: FONTS.black,
  },
});
