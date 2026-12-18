import React, { useEffect } from "react";
import { I18nManager, Platform, View } from "react-native";
import { Image } from "expo-image";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  useFonts,
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_900Black,
} from "@expo-google-fonts/cairo";
import { AuthProvider } from "@/context/AuthContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { CartProvider } from "@/context/CartContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { OrdersHistoryProvider } from "@/context/OrdersHistoryContext";
import { StorefrontProvider } from "@/context/StorefrontContext";
import { ToastProvider } from "@/context/ToastContext";
import { COLORS } from "@/constants/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

if (Platform.OS !== "web") {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  I18nManager.swapLeftAndRightInRTL?.(true);
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_900Black,
  });

  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.documentElement.dir = "rtl";
      document.documentElement.lang = "ar";
      if (!document.getElementById("abu-ammar-web-polish")) {
        const style = document.createElement("style");
        style.id = "abu-ammar-web-polish";
        style.textContent = `
          html, body { overscroll-behavior-y: none; }
          ::-webkit-scrollbar { width: 0px; height: 0px; }
          input, textarea { direction: rtl; }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.navy,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            borderWidth: 2,
            borderColor: "rgba(251, 146, 60, 0.55)",
            backgroundColor: "#0f1e36",
            overflow: "hidden",
          }}
        >
          <Image
            source={require("../assets/icon.png")}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
          />
        </View>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
      <SafeAreaProvider style={{ flex: 1, direction: "rtl" }}>
      <AuthProvider>
        <StorefrontProvider>
          <FavoritesProvider>
            <OrdersHistoryProvider>
              <CartProvider>
                <ToastProvider>
                  <StatusBar style="light" />
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: COLORS.bg },
                    }}
                  >
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen
                      name="admin/login"
                      options={{ headerShown: false, presentation: "modal" }}
                    />
                    <Stack.Screen name="admin/index" options={{ headerShown: false }} />
                  </Stack>
                </ToastProvider>
              </CartProvider>
            </OrdersHistoryProvider>
          </FavoritesProvider>
        </StorefrontProvider>
      </AuthProvider>
    </SafeAreaProvider>
    </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
