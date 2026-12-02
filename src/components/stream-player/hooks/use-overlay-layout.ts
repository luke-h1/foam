import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getOverlayLayout } from '../util/getOverlayLayout';

export function useOverlayLayout(isLandscape?: boolean) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  return getOverlayLayout({ insets, isLandscape, windowHeight, windowWidth });
}
