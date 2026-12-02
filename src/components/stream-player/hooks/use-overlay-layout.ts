import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getOverlayLayout } from '../util/getOverlayLayout';

export function useOverlayLayout(isLandscape: boolean) {
  return getOverlayLayout(useSafeAreaInsets(), isLandscape);
}
