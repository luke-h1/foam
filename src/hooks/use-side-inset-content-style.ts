import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SideInsetBaseStyle extends ViewStyle {
  paddingHorizontal?: number;
}

export function useSideInsetContentStyle(
  baseStyle: SideInsetBaseStyle,
): StyleProp<ViewStyle> {
  const insets = useSafeAreaInsets();
  const basePadding = baseStyle.paddingHorizontal ?? 0;

  return useMemo(
    () => [
      baseStyle,
      {
        paddingLeft: basePadding + insets.left,
        paddingRight: basePadding + insets.right,
      },
    ],
    [baseStyle, basePadding, insets.left, insets.right],
  );
}
