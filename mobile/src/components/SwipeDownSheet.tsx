import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FONTS, rtlRow, RTL_TEXT_ALIGN } from "@/constants/theme";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";

interface SwipeDownSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxHeight?: `${number}%` | number;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

const USE_NATIVE = Platform.OS !== "web";

export function SwipeDownSheet({
  visible,
  onClose,
  title,
  children,
  footer,
  maxHeight = "92%",
  contentContainerStyle,
}: SwipeDownSheetProps) {
  const insets = useSafeAreaInsets();
  const { isTablet, maxSheetWidth } = useResponsiveLayout();
  const translateY = useRef(new Animated.Value(0)).current;
  const scrollYRef = useRef(0);
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const setScrollEnabled = (enabled: boolean) => {
    (
      scrollViewRef.current as unknown as {
        setNativeProps?: (props: { scrollEnabled: boolean }) => void;
      } | null
    )?.setNativeProps?.({ scrollEnabled: enabled });
  };

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
      scrollYRef.current = 0;
      setScrollEnabled(true);
    }
  }, [visible, translateY]);

  const finishDrag = (dy: number, vy: number) => {
    setScrollEnabled(true);
    if (dy > 75 || vy > 0.55) {
      Animated.timing(translateY, {
        toValue: 650,
        duration: 160,
        useNativeDriver: USE_NATIVE,
      }).start(() => {
        onCloseRef.current();
      });
    } else {
      Animated.spring(translateY, {
        toValue: 0,
        bounciness: 6,
        useNativeDriver: USE_NATIVE,
      }).start();
    }
  };

  const headerPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onMoveShouldSetPanResponderCapture: (_, g) =>
        g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        setScrollEnabled(false);
      },
      onPanResponderMove: (_, g) => {
        translateY.setValue(Math.max(0, g.dy));
      },
      onPanResponderRelease: (_, g) => finishDrag(g.dy, g.vy),
      onPanResponderTerminate: () => {
        setScrollEnabled(true);
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: USE_NATIVE,
        }).start();
      },
    })
  ).current;

  const bodyPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        scrollYRef.current <= 2 &&
        g.dy > 6 &&
        Math.abs(g.dy) > Math.abs(g.dx),
      onMoveShouldSetPanResponderCapture: (_, g) =>
        scrollYRef.current <= 2 &&
        g.dy > 6 &&
        Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        setScrollEnabled(false);
      },
      onPanResponderMove: (_, g) => {
        translateY.setValue(Math.max(0, g.dy));
      },
      onPanResponderRelease: (_, g) => finishDrag(g.dy, g.vy),
      onPanResponderTerminate: () => {
        setScrollEnabled(true);
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: USE_NATIVE,
        }).start();
      },
    })
  ).current;

  const backdropOpacity = translateY.interpolate({
    inputRange: [0, 350],
    outputRange: [1, 0.15],
    extrapolate: "clamp",
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Animated.View
          style={[styles.backdrop, { opacity: backdropOpacity }]}
        >
          <Pressable style={styles.backdropPress} onPress={onClose} />
        </Animated.View>

        <Animated.View
          collapsable={false}
          style={[
            styles.sheet,
            isTablet && {
              maxWidth: maxSheetWidth,
              width: "100%",
              alignSelf: "center",
            },
            { maxHeight, transform: [{ translateY }] },
          ]}
        >
          <View
            collapsable={false}
            {...headerPan.panHandlers}
            style={
              Platform.OS === "web"
                ? ({ touchAction: "none", userSelect: "none" } as unknown as ViewStyle)
                : undefined
            }
          >
            <View style={styles.handleBar} />
            <View style={[styles.header, { flexDirection: rtlRow() }]}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                <Ionicons name="close" size={20} color={COLORS.text} />
              </Pressable>
            </View>
          </View>

          <View
            collapsable={false}
            style={styles.bodyWrap}
            {...bodyPan.panHandlers}
          >
            <ScrollView
              ref={scrollViewRef}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
              overScrollMode="never"
              nestedScrollEnabled
              scrollEventThrottle={16}
              onScroll={(e) => {
                scrollYRef.current = e.nativeEvent.contentOffset.y;
              }}
              contentContainerStyle={[
                styles.scrollContent,
                contentContainerStyle,
              ]}
            >
              {children}
            </ScrollView>
          </View>

          {footer ? (
            <View
              style={[
                styles.footer,
                { paddingBottom: Math.max(insets.bottom, 14) },
              ]}
            >
              {footer}
            </View>
          ) : (
            <View style={{ height: Math.max(insets.bottom, 8) }} />
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
    direction: "rtl",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.58)",
  },
  backdropPress: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    overflow: "hidden",
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#cbd5e1",
    alignSelf: "center",
    marginBottom: 8,
  },
  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    flex: 1,
    fontSize: 16.5,
    fontFamily: FONTS.black,
    color: COLORS.text,
    textAlign: RTL_TEXT_ALIGN,
    writingDirection: "rtl",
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
  bodyWrap: {
    flexShrink: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
