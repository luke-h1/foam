import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { theme } from '@app/styles/themes';

/**
 * Edge offsets the overlay and its loading-time back button share, so both
 * place the back button in the same spot.
 */
export function useOverlayLayout() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isPortrait = windowHeight >= windowWidth;
  const edgePad = isPortrait ? theme.space12 : theme.space20;

  return {
    bottomOffset: isPortrait ? theme.space8 : insets.bottom + 12,
    edgePad,
    headerTopOffset: isPortrait ? theme.space12 : insets.top + 8,
    horizontalInsetStyle: {
      paddingHorizontal: 0,
      paddingLeft: edgePad,
      paddingRight: edgePad,
    },
    isPortrait,
  };
}
