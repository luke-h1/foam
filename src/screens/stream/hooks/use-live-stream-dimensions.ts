import { useMemo } from 'react';

import { getLiveStreamChatDimensions } from '../util/getLiveStreamChatDimensions';
import {
  getLiveStreamVideoDimensions,
  type GetLiveStreamVideoDimensionsOptions,
} from '../util/getLiveStreamVideoDimensions';

interface LiveStreamDimensionsInput extends Omit<
  GetLiveStreamVideoDimensionsOptions,
  'screenWidth'
> {
  contentWidth: number;
  isChatVisibleForLayout: boolean;
}

export function useLiveStreamDimensions({
  contentWidth,
  fullscreenChatMode,
  isChatEnabled,
  isChatVisible,
  isChatVisibleForLayout,
  isLandscape,
  isStreamEnabled,
  landscapeChatWidth,
  layoutHeight,
}: LiveStreamDimensionsInput) {
  const videoDimensions = useMemo(
    () =>
      getLiveStreamVideoDimensions({
        fullscreenChatMode,
        isChatEnabled,
        isChatVisible,
        isLandscape,
        landscapeChatWidth,
        layoutHeight,
        isStreamEnabled,
        screenWidth: contentWidth,
      }),
    [
      fullscreenChatMode,
      isChatEnabled,
      isChatVisible,
      isLandscape,
      landscapeChatWidth,
      layoutHeight,
      isStreamEnabled,
      contentWidth,
    ],
  );

  const chatDimensions = useMemo(
    () =>
      getLiveStreamChatDimensions({
        fullscreenChatMode,
        isChatEnabled,
        isLandscape,
        landscapeChatWidth,
        layoutHeight,
        isStreamEnabled,
        screenWidth: contentWidth,
      }),
    [
      fullscreenChatMode,
      isChatEnabled,
      isLandscape,
      landscapeChatWidth,
      layoutHeight,
      isStreamEnabled,
      contentWidth,
    ],
  );

  const isLandscapeChatHidden = !isChatVisibleForLayout && isLandscape;

  return {
    chatDimensions,
    effectiveChatHeight: isLandscapeChatHidden ? 0 : chatDimensions.height,
    effectiveChatWidth: isLandscapeChatHidden ? 0 : chatDimensions.width,
    isLandscapeChatHidden,
    videoDimensions,
  };
}
