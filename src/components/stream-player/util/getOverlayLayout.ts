import type { EdgeInsets } from 'react-native-safe-area-context';

import { theme } from '@app/styles/themes';

interface GetOverlayLayoutOptions {
  insets: EdgeInsets;
  /**
   * The orientation the screen laid out for. Window dimensions can lag a
   * rotation, so a screen that resolved them wins over the raw window size.
   */
  isLandscape?: boolean;
  windowHeight: number;
  windowWidth: number;
}

export function getOverlayLayout({
  insets,
  isLandscape,
  windowHeight,
  windowWidth,
}: GetOverlayLayoutOptions) {
  const isPortrait =
    isLandscape === undefined ? windowHeight >= windowWidth : !isLandscape;
  const edgePadding = isPortrait ? theme.space12 : theme.space20;

  return {
    bottomOffset: isPortrait ? theme.space8 : insets.bottom + 12,
    edgePadding,
    headerTopOffset: isPortrait ? theme.space12 : insets.top + 8,
    horizontalInsetStyle: {
      paddingHorizontal: 0,
      paddingLeft: edgePadding,
      paddingRight: edgePadding,
    },
    isPortrait,
  };
}
