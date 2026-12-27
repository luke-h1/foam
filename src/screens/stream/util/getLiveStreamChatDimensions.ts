import type { FullscreenChatMode } from '../types';
import { clampLandscapeChatWidth } from './clampLandscapeChatWidth';
import { getDefaultLandscapeChatWidth } from './getDefaultLandscapeChatWidth';

export type LiveStreamChatDimensions = {
  width: number;
  height: number;
};

export interface GetLiveStreamChatDimensionsOptions {
  fullscreenChatMode: FullscreenChatMode;
  isChatEnabled: boolean;
  isLandscape: boolean;
  landscapeChatWidth: number | null;
  layoutHeight: number;
  isStreamEnabled: boolean;
  screenWidth: number;
}

export function getLiveStreamChatDimensions({
  fullscreenChatMode,
  isChatEnabled,
  isLandscape,
  landscapeChatWidth,
  layoutHeight,
  isStreamEnabled,
  screenWidth,
}: GetLiveStreamChatDimensionsOptions): LiveStreamChatDimensions {
  if (!isChatEnabled) {
    return { width: 0, height: 0 };
  }

  if (!isStreamEnabled) {
    return {
      width: Math.max(1, screenWidth),
      height: Math.max(1, layoutHeight),
    };
  }

  if (isLandscape) {
    return {
      width: clampLandscapeChatWidth(
        landscapeChatWidth ??
          getDefaultLandscapeChatWidth(fullscreenChatMode, screenWidth),
        screenWidth,
        fullscreenChatMode,
      ),
      height: Math.max(1, layoutHeight),
    };
  }

  const videoHeight = screenWidth * (9 / 16);

  return {
    width: Math.max(1, screenWidth),
    height: Math.max(1, layoutHeight - videoHeight),
  };
}
