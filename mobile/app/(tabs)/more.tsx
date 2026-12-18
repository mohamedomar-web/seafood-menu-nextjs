import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { CustomerProfileModal } from "@/components/CustomerProfileModal";
import { OrdersHistoryModal } from "@/components/OrdersHistoryModal";
import { ScreenHeader } from "@/components/ScreenHeader";
import {
  ContactNumbersModal,
  FaqModal,
  StoreInfoModal,
} from "@/components/StoreSupportModals";
import { DEFAULT_POSTER_SETTINGS } from "@/constants/catalog";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useOrdersHistory } from "@/context/OrdersHistoryContext";
import { useStorefront } from "@/context/StorefrontContext";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { openWhatsApp } from "@/utils/contact";
import { getCairoStoreStatus } from "@/utils/storeHours";

export default function AccountScreen() {
  const { maxFormWidth } = useResponsiveLayout();
  const { data } = useStorefront();
  const { isAuthenticated } = useAuth();
  const { profile, orders } = useOrdersHistory();

  const [profileVisible, setProfileVisible] = useState(false);
  const [ordersVisible, setOrdersVisible] = useState(false);
  const [storeInfoVisible, setStoreInfoVisible] = useState(false);
  const [contactVisible, setContactVisible] = useState(false);
  const [faqVisible, setFaqVisible] = useState(false);

  const poster = data?.posterSettings || DEFAULT_POSTER_SETTINGS;
  const storeStatus = getCairoStoreStatus();
  const hasProfile = Boolean(
    profile.name.trim() || profile.phone.trim() || profile.address.trim()
  );
  const profileDetails = [profile.phone.trim(), profile.address.trim()]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={styles.container}>
      <ScreenHeader
        pageName="حسابي"
        pageIcon="person-outline"
        subtitle={profile.name.trim() || undefined}
        maxWidth={maxFormWidth}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { maxWidth: maxFormWidth, width: "100%", alignSelf: "center" },
        ]}
      >
        <View style={[styles.statusRow, { flexDirection: rtlRow() }]}>
          <View
            style={[
              styles.statusPill,
              !storeStatus.isOpen && styles.statusPillClosed,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                !storeStatus.isOpen && { color: "#b45309" },
              ]}
            >
              {storeStatus.label}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => setProfileVisible(true)}
          style={({ pressed }) => [
            styles.profileCard,
            !hasProfile && styles.profileCardEmpty,
            pressed && { opacity: 0.9 },
          ]}
        >
          <View style={[styles.profileCardRow, { flexDirection: rtlRow() }]}>
            <View
              style={[
                styles.profileIconBox,
                !hasProfile && { backgroundColor: "#ffedd5" },
              ]}
            >
              <Ionicons
                name={hasProfile ? "person-outline" : "person-add-outline"}
                size={22}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.profileCardText}>
              <Text style={styles.profileCardTitle} numberOfLines={1}>
                {hasProfile
                  ? profile.name.trim() || "بياناتي للتوصيل"
                  : "أضف بياناتك الشخصية"}
              </Text>
              <Text style={styles.profileCardSub} numberOfLines={2}>
                {hasProfile
                  ? profileDetails ||
                    `${
                      profile.mode === "delivery"
                        ? "توصيل للمنزل"
                        : "استلام من المحل"
                    } · ${profile.paymentMethod}`
                  : "اكتب اسمك وموبايلك وعنوانك هنا لتسريع الطلب عبر واتساب"}
              </Text>
            </View>
            <View
              style={[
                styles.profileCtaBadge,
                hasProfile && styles.profileCtaBadgeFilled,
                { flexDirection: rtlRow() },
              ]}
            >
              <Ionicons
                name={hasProfile ? "create-outline" : "add"}
                size={14}
                color={hasProfile ? COLORS.primary : "#ffffff"}
              />
              <Text
                style={[
                  styles.profileCtaText,
                  hasProfile && styles.profileCtaTextFilled,
                ]}
              >
                {hasProfile ? "تحديث البيانات" : "إضافة البيانات"}
              </Text>
            </View>
          </View>
        </Pressable>

        <View style={[styles.quickRow, { flexDirection: rtlRow() }]}>
          <Pressable
            onPress={() => setOrdersVisible(true)}
            style={styles.quickCard}
          >
            <View style={[styles.quickTop, { flexDirection: rtlRow() }]}>
              <View style={[styles.quickIcon, { backgroundColor: "#e0f2fe" }]}>
                <Ionicons name="receipt-outline" size={20} color="#0284c7" />
              </View>
              {orders.length > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{orders.length}</Text>
                </View>
              )}
            </View>
            <Text style={styles.quickTitle}>طلباتي</Text>
            <Text style={styles.quickSub}>عرض وإعادة الطلب</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              openWhatsApp(
                poster.phone1,
                "مرحباً أسماك أبو عمار، أود الاستفسار والطلب"
              )
            }
            style={styles.quickCard}
          >
            <View style={[styles.quickTop, { flexDirection: rtlRow() }]}>
              <View
                style={[
                  styles.quickIcon,
                  { backgroundColor: COLORS.emeraldLight },
                ]}
              >
                <Ionicons
                  name="logo-whatsapp"
                  size={20}
                  color={COLORS.emerald}
                />
              </View>
            </View>
            <Text style={styles.quickTitle}>واتساب مباشر</Text>
            <Text style={styles.quickSub}>طلب أو استفسار فوري</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>عن المحل والمساعدة</Text>
        <View style={styles.listCard}>
          <Pressable
            onPress={() => setStoreInfoVisible(true)}
            style={[styles.listRow, { flexDirection: rtlRow() }]}
          >
            <View
              style={[
                styles.rowIcon,
                { backgroundColor: COLORS.primaryLight },
              ]}
            >
              <Ionicons
                name="location-outline"
                size={18}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>العنوان ومواعيد العمل</Text>
              <Text style={styles.rowSub}>الورديان، الإسكندرية · 10 ص – 6 م</Text>
            </View>
            <Ionicons name="chevron-back" size={18} color="#94a3b8" />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={() => setContactVisible(true)}
            style={[styles.listRow, { flexDirection: rtlRow() }]}
          >
            <View
              style={[
                styles.rowIcon,
                { backgroundColor: COLORS.emeraldLight },
              ]}
            >
              <Ionicons name="call-outline" size={18} color={COLORS.emerald} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>
                أرقام التواصل وفودافون / أورانج كاش
              </Text>
              <Text style={styles.rowSub}>اتصال مباشر أو نسخ أرقام المحافظ</Text>
            </View>
            <Ionicons name="chevron-back" size={18} color="#94a3b8" />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={() => setFaqVisible(true)}
            style={[styles.listRow, { flexDirection: rtlRow() }]}
          >
            <View style={[styles.rowIcon, { backgroundColor: "#f1f5f9" }]}>
              <Ionicons
                name="help-circle-outline"
                size={18}
                color={COLORS.navy}
              />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>الأسئلة الشائعة</Text>
              <Text style={styles.rowSub}>التوصيل، التسوية، وطرق الدفع</Text>
            </View>
            <Ionicons name="chevron-back" size={18} color="#94a3b8" />
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>الإدارة</Text>
        <Pressable
          onPress={() =>
            router.push(isAuthenticated ? "/admin" : "/admin/login")
          }
          style={styles.adminCard}
        >
          <View style={[styles.adminRow, { flexDirection: rtlRow() }]}>
            <View style={styles.adminIcon}>
              <Ionicons name="settings" size={20} color="#fbbf24" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.adminTitle}>لوحة تحكم الإدارة</Text>
              <Text style={styles.adminSub}>
                {isAuthenticated
                  ? "مسجل الدخول · تعديل الأسعار والمنيو"
                  : "تسجيل دخول الإدارة"}
              </Text>
            </View>
            <Ionicons name="chevron-back" size={18} color="#94a3b8" />
          </View>
        </Pressable>
      </ScrollView>

      <CustomerProfileModal
        visible={profileVisible}
        onClose={() => setProfileVisible(false)}
      />
      <OrdersHistoryModal
        visible={ordersVisible}
        onClose={() => setOrdersVisible(false)}
      />
      <StoreInfoModal
        visible={storeInfoVisible}
        poster={poster}
        onClose={() => setStoreInfoVisible(false)}
      />
      <ContactNumbersModal
        visible={contactVisible}
        poster={poster}
        onClose={() => setContactVisible(false)}
      />
      <FaqModal visible={faqVisible} onClose={() => setFaqVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 16,
    paddingBottom: 14,
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  profileRow: {
    alignItems: "center",
    gap: 12,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(234, 88, 12, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(251, 146, 60, 0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: { flex: 1 },
  profileName: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: FONTS.black,
    textAlign: RTL_TEXT_ALIGN,
  },
  profileSub: {
    color: "#cbd5e1",
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    textAlign: RTL_TEXT_ALIGN,
    marginTop: 2,
  },
  editBtn: {
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  editBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontFamily: FONTS.bold,
  },
  statusRow: {
    marginTop: 10,
  },
  statusPill: {
    backgroundColor: "rgba(5, 150, 105, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.4)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPillClosed: {
    backgroundColor: "rgba(245, 158, 11, 0.18)",
    borderColor: "rgba(251, 191, 36, 0.4)",
  },
  statusText: {
    color: "#6ee7b7",
    fontSize: 11,
    fontFamily: FONTS.bold,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
  },
  quickRow: {
    gap: 10,
    marginBottom: 16,
  },
  quickCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickTop: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadge: {
    backgroundColor: "#0284c7",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countText: {
    color: "#ffffff",
    fontSize: 11,
    fontFamily: FONTS.black,
  },
  quickTitle: {
    fontSize: 14,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  quickSub: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  listCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    overflow: "hidden",
  },
  listRow: {
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: { flex: 1 },
  rowTitle: {
    fontSize: 13.5,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
  },
  rowSub: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginHorizontal: 14,
  },
  adminCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  adminRow: {
    alignItems: "center",
    gap: 12,
  },
  adminIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: "rgba(245, 158, 11, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  adminTitle: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.black,
    textAlign: RTL_TEXT_ALIGN,
  },
  adminSub: {
    color: "#cbd5e1",
    fontSize: 11,
    fontFamily: FONTS.regular,
    textAlign: RTL_TEXT_ALIGN,
  },
  profileCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 14,
  },
  profileCardEmpty: {
    backgroundColor: COLORS.primaryLight,
    borderColor: "#fed7aa",
    borderWidth: 1.5,
  },
  profileCardRow: {
    alignItems: "center",
    gap: 10,
  },
  profileIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  profileCardText: {
    flex: 1,
    minWidth: 0,
  },
  profileCardTitle: {
    fontSize: 14.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
  },
  profileCardSub: {
    marginTop: 2,
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    color: COLORS.textMuted,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
    lineHeight: 17,
  },
  profileCtaBadge: {
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  profileCtaBadgeFilled: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: "#fed7aa",
  },
  profileCtaText: {
    color: "#ffffff",
    fontSize: 11.5,
    fontFamily: FONTS.bold,
  },
  profileCtaTextFilled: {
    color: COLORS.primary,
  },
});
