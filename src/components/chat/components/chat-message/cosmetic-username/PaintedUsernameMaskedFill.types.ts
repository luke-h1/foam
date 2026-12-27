import type { StyleProp, TextStyle } from 'react-native';

import type { PaintData } from '@app/types/seven-tv/cosmetics';

export interface PaintedUsernameMaskedFillProps {
  displayUsername: string;
  fallbackColor: string;
  paint: PaintData;
  maskTextStyle: StyleProp<TextStyle>;
}
