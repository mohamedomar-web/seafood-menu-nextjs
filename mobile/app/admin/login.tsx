import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FONTS, rtlInputStyle, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";

export default function AdminLoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!username.trim() || !password) {
      setError("يرجى إدخال اسم المستخدم وكلمة المرور.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await login(username.trim(), password);
      router.replace("/admin");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "بيانات الدخول غير صحيحة."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { paddingTop: insets.top + 12 }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/");
          }}
          style={[styles.backBtn, { flexDirection: rtlRow() }]}
        >
          <Ionicons name="arrow-forward" size={18} color="#e2e8f0" />
          <Text style={styles.backText}>العودة للمنيو</Text>
        </Pressable>

        <View style={styles.card}>
          <Image
            source={require("../../assets/icon.png")}
            style={styles.logo}
            contentFit="contain"
          />
          <Text style={styles.title}>دخول إدارة أسماك أبو عمار</Text>
          <Text style={styles.subtitle}>
            تعديل الأسعار، الاستيراد الذكي بالصورة، وإدارة المنيو
          </Text>

          {Boolean(error) && (
            <View style={[styles.errorBox, { flexDirection: rtlRow() }]}>
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color="#fca5a5"
              />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Text style={styles.label}>اسم المستخدم</Text>
          <View style={[styles.inputWrap, { flexDirection: rtlRow() }]}>
            <Ionicons name="person-outline" size={18} color="#94a3b8" />
            <TextInput
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              placeholder="admin"
              placeholderTextColor="#64748b"
              style={[styles.input, rtlInputStyle]}
              returnKeyType="next"
            />
          </View>

          <Text style={styles.label}>كلمة المرور</Text>
          <View style={[styles.inputWrap, { flexDirection: rtlRow() }]}>
            <Ionicons name="lock-closed-outline" size={18} color="#94a3b8" />
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholder="••••••••"
              placeholderTextColor="#64748b"
              style={[styles.input, rtlInputStyle]}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <Pressable
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={8}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color="#94a3b8"
              />
            </Pressable>
          </View>

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitText}>تسجيل الدخول</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.navy,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingBottom: 32,
  },
  backBtn: {
    alignItems: "center",
    gap: 6,
    marginBottom: 28,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  backText: {
    color: "#e2e8f0",
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: COLORS.navyLight,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: "#334155",
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignSelf: "center",
    marginBottom: 12,
    backgroundColor: "#0f172a",
  },
  title: {
    color: "#ffffff",
    fontSize: 19,
    fontFamily: FONTS.black,
    textAlign: "center",
    marginBottom: 4,
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    textAlign: "center",
    marginBottom: 20,
  },
  errorBox: {
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(220, 38, 38, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(220, 38, 38, 0.45)",
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    color: "#fca5a5",
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    textAlign: RTL_TEXT_ALIGN,
  },
  label: {
    color: "#e2e8f0",
    fontSize: 12.5,
    fontFamily: FONTS.bold,
    textAlign: RTL_TEXT_ALIGN,
    marginBottom: 6,
  },
  inputWrap: {
    alignItems: "center",
    gap: 10,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    color: "#ffffff",
    fontSize: 14,
    fontFamily: FONTS.semiBold,
  },
  submitBtn: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  submitText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: FONTS.black,
  },
});
