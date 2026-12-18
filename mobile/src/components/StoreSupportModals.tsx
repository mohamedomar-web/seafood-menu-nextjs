import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { SwipeDownSheet } from "@/components/SwipeDownSheet";
import { FAQ_ITEMS, STORE_LOCATION } from "@/constants/catalog";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import type { PosterSettings } from "@/types";
import {
  cleanAddressText,
  openPhoneCall,
  openWhatsApp,
} from "@/utils/contact";

export function StoreInfoModal({
  visible,
  poster,
  onClose,
}: {
  visible: boolean;
  poster: PosterSettings;
  onClose: () => void;
}) {
  return (
    <SwipeDownSheet
      visible={visible}
      onClose={onClose}
      title="العنوان ومواعيد العمل"
    >
      <View style={styles.card}>
        <View style={[styles.infoRow, { flexDirection: rtlRow() }]}>
          <View style={styles.infoIconBox}>
            <Ionicons name="location-outline" size={18} color={COLORS.primary} />
          </View>
          <Text style={styles.infoText}>
            {cleanAddressText(poster.address)}
          </Text>
        </View>

        <View style={[styles.infoRow, { flexDirection: rtlRow() }]}>
          <View style={styles.infoIconBox}>
            <Ionicons name="time-outline" size={18} color={COLORS.primary} />
          </View>
          <Text style={styles.infoSub}>{STORE_LOCATION.hours}</Text>
        </View>

        <View style={[styles.infoRow, { flexDirection: rtlRow() }]}>
          <View style={styles.infoIconBox}>
            <Ionicons name="bicycle-outline" size={18} color={COLORS.primary} />
          </View>
          <Text style={styles.infoSub}>{STORE_LOCATION.deliveryAreas}</Text>
        </View>

        <Pressable
          onPress={() => Linking.openURL(STORE_LOCATION.mapsUrl)}
          style={[styles.mapBtn, { flexDirection: rtlRow() }]}
        >
          <Ionicons name="navigate" size={18} color="#ffffff" />
          <Text style={styles.mapBtnText}>فتح الموقع على خرائط Google</Text>
        </Pressable>
      </View>
    </SwipeDownSheet>
  );
}

export function ContactNumbersModal({
  visible,
  poster,
  onClose,
}: {
  visible: boolean;
  poster: PosterSettings;
  onClose: () => void;
}) {
  const { showToast } = useToast();

  async function handleCopyPhone(phone: string) {
    await Clipboard.setStringAsync(phone.replace(/\s+/g, ""));
    showToast("تم نسخ الرقم");
  }

  return (
    <SwipeDownSheet
      visible={visible}
      onClose={onClose}
      title="أرقام التواصل وفودافون / أورانج كاش"
    >
      <View style={styles.phoneList}>
        <View style={[styles.phoneRow, { flexDirection: rtlRow() }]}>
          <Pressable
            onPress={() => openPhoneCall(poster.phone1)}
            style={[styles.phoneTap, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="call" size={18} color={COLORS.primary} />
            <Text style={styles.phoneLabel}>{poster.phone1_label}</Text>
            <Text style={styles.phoneVal}>{poster.phone1}</Text>
          </Pressable>
          <Pressable
            onPress={() => handleCopyPhone(poster.phone1)}
            hitSlop={8}
            style={styles.copyBtn}
          >
            <Ionicons name="copy-outline" size={17} color={COLORS.textMuted} />
          </Pressable>
        </View>

        <View style={[styles.phoneRow, { flexDirection: rtlRow() }]}>
          <Pressable
            onPress={() => openPhoneCall(poster.phone2)}
            style={[styles.phoneTap, { flexDirection: rtlRow() }]}
          >
            <Ionicons name="call" size={18} color={COLORS.primary} />
            <Text style={styles.phoneLabel}>{poster.phone2_label}</Text>
            <Text style={styles.phoneVal}>{poster.phone2}</Text>
          </Pressable>
          <Pressable
            onPress={() => handleCopyPhone(poster.phone2)}
            hitSlop={8}
            style={styles.copyBtn}
          >
            <Ionicons name="copy-outline" size={17} color={COLORS.textMuted} />
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={() =>
          openWhatsApp(
            poster.phone1,
            "مرحباً أسماك أبو عمار، أود الاستفسار والطلب"
          )
        }
        style={[styles.waBtn, { flexDirection: rtlRow() }]}
      >
        <Ionicons name="logo-whatsapp" size={18} color="#ffffff" />
        <Text style={styles.waBtnText}>تواصل معنا عبر واتساب</Text>
      </Pressable>
    </SwipeDownSheet>
  );
}

export function FaqModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <SwipeDownSheet visible={visible} onClose={onClose} title="الأسئلة الشائعة">
      <View style={styles.card}>
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openFaqIdx === idx;
          return (
            <Pressable
              key={idx}
              onPress={() => setOpenFaqIdx(isOpen ? null : idx)}
              style={[styles.faqItem, idx === 0 && { borderTopWidth: 0 }]}
            >
              <View style={[styles.faqHeader, { flexDirection: rtlRow() }]}>
                <Text style={styles.faqQ}>{item.q}</Text>
                <Ionicons
                  name={isOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={COLORS.textMuted}
                />
              </View>
              {isOpen && <Text style={styles.faqA}>{item.a}</Text>}
            </Pressable>
          );
        })}
      </View>
    </SwipeDownSheet>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoRow: {
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  infoIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    lineHeight: 20,
  },
  infoSub: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    lineHeight: 19,
  },
  mapBtn: {
    marginTop: 4,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  mapBtnText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontFamily: FONTS.bold,
  },
  phoneList: {
    gap: 10,
    marginBottom: 14,
  },
  phoneRow: {
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  phoneTap: {
    flex: 1,
    alignItems: "center",
    gap: 8,
  },
  phoneLabel: {
    flex: 1,
    fontSize: 12,
    fontFamily: FONTS.semiBold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  phoneVal: {
    fontSize: 14,
    fontFamily: FONTS.black,
    color: COLORS.primary,
  },
  copyBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  waBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.emerald,
    paddingVertical: 13,
    borderRadius: 12,
  },
  waBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.bold,
  },
  faqItem: {
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingVertical: 11,
  },
  faqHeader: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  faqQ: {
    flex: 1,
    fontSize: 13,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  faqA: {
    marginTop: 6,
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    lineHeight: 19,
  },
});
