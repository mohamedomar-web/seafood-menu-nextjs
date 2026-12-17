import { useWindowDimensions } from "react-native";

export interface ResponsiveLayout {
  width: number;
  height: number;
  isTablet: boolean;
  isLargeTablet: boolean;
  isLandscape: boolean;
  gridColumns: 1 | 2 | 3;
  adminColumns: 1 | 2;
  maxContentWidth: number;
  maxFormWidth: number;
  maxSheetWidth: number;
}

/**
 * Provides responsive breakpoints and layout dimensions for phones and tablets
 * in both portrait and landscape orientations.
 */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 700;
  const isLargeTablet = width >= 1024;
  const isLandscape = width > height;

  const gridColumns: 1 | 2 | 3 = isLargeTablet ? 3 : isTablet ? 2 : 1;
  const adminColumns: 1 | 2 = isTablet ? 2 : 1;

  const maxContentWidth = isLargeTablet ? 1040 : isTablet ? 860 : width;
  const maxFormWidth = isTablet ? 700 : width;
  const maxSheetWidth = isTablet ? 640 : width;

  return {
    width,
    height,
    isTablet,
    isLargeTablet,
    isLandscape,
    gridColumns,
    adminColumns,
    maxContentWidth,
    maxFormWidth,
    maxSheetWidth,
  };
}
