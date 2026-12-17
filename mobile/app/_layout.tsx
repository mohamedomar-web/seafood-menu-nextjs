import React, { useEffect } from "react";
import { I18nManager, Platform } from "react-native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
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

if (Platform.OS !== "web" && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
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
    return null;
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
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
  );
}
