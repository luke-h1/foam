import { PixelRatio } from 'react-native';

import type { EmoteImageScale } from '@app/types/emote';

/**
 * Picker grid cells render at ~40pt; 2x keeps the sheet from decoding hundreds
 * of 4x animated AVIFs at once (see issue #594).
 */
export const EMOTE_PICKER_SCALE: EmoteImageScale = '2x';

export const CHAT_ROW_EMOTE_SCALE: EmoteImageScale = '3x';

/**
 * Chat rows draw emotes at 26 to 34pt. On a 2x screen that is at most 68
 * device pixels, which a provider's 2x asset (56 to 64px) covers. The 3x asset
 * would decode more than twice the pixels for every animated frame.
 */
export function getChatRowAnimatedEmoteScale(
  pixelRatio: number = PixelRatio.get(),
): EmoteImageScale {
  return pixelRatio > 2 ? CHAT_ROW_EMOTE_SCALE : '2x';
}
