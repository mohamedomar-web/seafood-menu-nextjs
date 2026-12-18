import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { COLORS, FONTS, rtlInputStyle, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useOrdersHistory } from "@/context/OrdersHistoryContext";
import { useToast } from "@/context/ToastContext";

interface CustomerProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

const PAYMENT_METHODS = [
  "كاش عند الاستلام",
  "فودافون كاش",
  "أورانج كاش",
] as const;

export function CustomerProfileModal({
  visible,
  onClose,
}: CustomerProfileModalProps) {
  const { profile, updateProfile } = useOrdersHistory();
  const { showToast } = useToast();

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [mode, setMode] = useState<"delivery" | "pickup">(profile.mode);
  const [paymentMethod, setPaymentMethod] =
    useState<(typeof PAYMENT_METHODS)[number]>(profile.paymentMethod);

  useEffect(() => {
    if (visible) {
      setName(profile.name);
      setPhone(profile.phone);
      setAddress(profile.address);
      setMode(profile.mode);
      setPaymentMethod(profile.paymentMethod);
    }
  }, [visible, profile]);

  function handleSave() {
    updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      mode,
      paymentMethod,
    });
    showToast("تم حفظ بياناتك الشخصية");
    onClose();
  }

  return (
    <SwipeDownSheet
      visible={visible}
      onClose={onClose}
      title="ملفي الشخصي وعنوان التوصيل"
      footer={
        <Pressable
          onPress={handleSave}
          style={[styles.saveBtn, { flexDirection: rtlRow() }]}
        >
          <Ionicons name="checkmark" size={18} color="#ffffff" />
          <Text style={styles.saveText}>حفظ بياناتي</Text>
        </Pressable>
      }
    >
      <Text style={styles.label}>الاسم الكامل</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="مثال: أحمد محمد"
        placeholderTextColor="#94a3b8"
        style={[styles.input, rtlInputStyle]}
      />

      <Text style={styles.label}>رقم الموبايل</Text>
      <TextInput
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="010XXXXXXXX"
        placeholderTextColor="#94a3b8"
        style={[styles.input, rtlInputStyle]}
      />

      <Text style={styles.label}>العنوان بالتفصيل والمنطقة</Text>
      <TextInput
        value={address}
        onChangeText={setAddress}
        multiline
        numberOfLines={3}
        placeholder="المنطقة، الشارع، رقم العمارة، الدور..."
        placeholderTextColor="#94a3b8"
        style={[
          styles.input,
          rtlInputStyle,
          { minHeight: 72, textAlignVertical: "top" },
        ]}
      />

      <Text style={styles.label}>طريقة الاستلام المفضلة</Text>
      <View style={[styles.modeRow, { flexDirection: rtlRow() }]}>
        <Pressable
          onPress={() => setMode("delivery")}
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
          onPress={() => setMode("pickup")}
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

      <Text style={styles.label}>طريقة الدفع المفضلة</Text>
      <View style={[styles.payRow, { flexDirection: rtlRow() }]}>
        {PAYMENT_METHODS.map((pm) => {
          const active = paymentMethod === pm;
          return (
            <Pressable
              key={pm}
              onPress={() => setPaymentMethod(pm)}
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
  );
}

const styles = StyleSheet.create({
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
  modeRow: { gap: 8, marginBottom: 14 },
  modeBtn: {
    flex: 1,
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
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
  modeTextActive: { color: "#ffffff" },
  payRow: { gap: 8, marginBottom: 8 },
  payChip: {
    flex: 1,
    paddingHorizontal: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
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
  payTextActive: { color: COLORS.primary },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  saveText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: FONTS.black,
  },
});
