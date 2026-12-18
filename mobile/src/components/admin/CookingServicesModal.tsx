import React, { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { COLORS, FONTS, rtlInputStyle, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import type { CookingService } from "@/types";

interface CookingServicesModalProps {
  visible: boolean;
  services: CookingService[];
  onClose: () => void;
  onSave: (services: CookingService[]) => void;
}

export function CookingServicesModal({
  visible,
  services,
  onClose,
  onSave,
}: CookingServicesModalProps) {
  const [list, setList] = useState<CookingService[]>([]);

  useEffect(() => {
    if (visible) {
      setList(services.map((s) => ({ ...s })));
    }
  }, [visible, services]);

  function updateItem(idx: number, field: "title" | "price", value: string) {
    setList((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  }

  return (
    <SwipeDownSheet
      visible={visible}
      onClose={onClose}
      title="أسعار خدمات التسوية"
      footer={
        <Pressable
          onPress={() => {
            onSave(list.filter((s) => s.title.trim() !== ""));
            onClose();
          }}
          style={[styles.saveBtn, { flexDirection: rtlRow() }]}
        >
          <Ionicons name="checkmark" size={18} color="#ffffff" />
          <Text style={styles.saveText}>حفظ التعديلات</Text>
        </Pressable>
      }
    >
      {list.map((srv, idx) => (
            <View key={idx} style={styles.card}>
              <View style={[styles.row, { flexDirection: rtlRow() }]}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.fieldLabel}>طريقة التسوية</Text>
                  <TextInput
                    value={srv.title}
                    onChangeText={(v) => updateItem(idx, "title", v)}
                    placeholder="قلي / سنجاري / شوي..."
                    placeholderTextColor="#94a3b8"
                    style={[styles.input, rtlInputStyle]}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>السعر</Text>
                  <TextInput
                    value={srv.price}
                    onChangeText={(v) => updateItem(idx, "price", v)}
                    placeholder="45 ج.م"
                    placeholderTextColor="#94a3b8"
                    style={[styles.input, rtlInputStyle]}
                  />
                </View>

                <Pressable
                  onPress={() =>
                    setList((prev) => prev.filter((_, i) => i !== idx))
                  }
                  style={styles.delBtn}
                  hitSlop={8}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={COLORS.danger}
                  />
                </Pressable>
              </View>
            </View>
          ))}

          <Pressable
            onPress={() =>
              setList((prev) => [...prev, { title: "", price: "" }])
            }
            style={[styles.addBtn, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="add" size={18} color={COLORS.primary} />
            <Text style={styles.addText}>إضافة طريقة تسوية</Text>
          </Pressable>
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
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  row: { alignItems: "flex-end", gap: 8 },
  fieldLabel: {
    fontSize: 11,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    marginBottom: 4,
  },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
  },
  delBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.dangerLight,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderStyle: "dashed",
    marginTop: 4,
  },
  addText: {
    color: COLORS.primary,
    fontSize: 13,
    fontFamily: FONTS.bold,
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
  saveText: { color: "#ffffff", fontSize: 15, fontFamily: FONTS.black },
});
