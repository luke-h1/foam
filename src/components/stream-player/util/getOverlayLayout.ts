import type { EdgeInsets } from 'react-native-safe-area-context';

import { theme } from '@app/styles/themes';

export function getOverlayLayout(insets: EdgeInsets, isLandscape: boolean) {
  const isPortrait = !isLandscape;
  const edgePadding = isPortrait ? theme.space12 : theme.space20;

  return {
    bottomOffset: isPortrait ? theme.space8 : insets.bottom + 12,
    edgePadding,
    headerTopOffset: isPortrait ? theme.space12 : insets.top + 8,
    edgePaddingStyle: { paddingHorizontal: edgePadding },
    isPortrait,
  };
}
