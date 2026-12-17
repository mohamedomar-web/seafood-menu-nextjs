import { useRef } from "react";
import { Animated, PanResponder, Platform } from "react-native";
import * as Haptics from "expo-haptics";

const USE_NATIVE = Platform.OS !== "web";

export function useHorizontalCategorySwipe({
  categories,
  activeCategory,
  onSelect,
}: {
  categories: readonly string[];
  activeCategory: string;
  onSelect: (id: string) => void;
}) {
  const slideX = useRef(new Animated.Value(0)).current;
  const activeRef = useRef(activeCategory);
  const categoriesRef = useRef(categories);
  const onSelectRef = useRef(onSelect);

  activeRef.current = activeCategory;
  categoriesRef.current = categories;
  onSelectRef.current = onSelect;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 22 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) <= 55 && Math.abs(g.vx) <= 0.45) return;

        const list = categoriesRef.current;
        const currentIdx = list.indexOf(activeRef.current);
        if (currentIdx === -1) return;

        // Arabic RTL: swiping right (dx > 0) moves to next category on the left
        const direction = g.dx > 0 ? 1 : -1;
        const nextIdx = currentIdx + direction;
        if (nextIdx < 0 || nextIdx >= list.length) return;

        Haptics.selectionAsync().catch(() => {});
        onSelectRef.current(list[nextIdx]);

        slideX.setValue(direction * 28);
        Animated.timing(slideX, {
          toValue: 0,
          duration: 170,
          useNativeDriver: USE_NATIVE,
        }).start();
      },
    })
  ).current;

  return {
    panHandlers: panResponder.panHandlers,
    slideStyle: { transform: [{ translateX: slideX }] },
  };
}
