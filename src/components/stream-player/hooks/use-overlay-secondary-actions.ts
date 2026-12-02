import { useCallback, useMemo } from 'react';

import type { NativeActionEvent } from '@expo/ui/community/menu';

import type { VodPlaybackRate } from '../constants';
import {
  buildOverlaySecondaryActions,
  parsePlaybackRateActionId,
} from '../util/overlaySecondaryActions';

export interface UseOverlaySecondaryActionsOptions {
  onCreateClipPress?: () => void;
  onPipPress?: () => void;
  onPlaybackRateChange?: (rate: VodPlaybackRate) => void;
  onRefresh?: () => void;
  onSharePress?: () => void;
  onSleepTimerPress?: () => void;
  pipActive?: boolean;
  playbackRate?: VodPlaybackRate;
  sleepTimerActive?: boolean;
}

export function useOverlaySecondaryActions({
  onCreateClipPress,
  onPipPress,
  onPlaybackRateChange,
  onRefresh,
  onSharePress,
  onSleepTimerPress,
  pipActive,
  playbackRate,
  sleepTimerActive,
}: UseOverlaySecondaryActionsOptions) {
  const actions = useMemo(
    () =>
      buildOverlaySecondaryActions({
        hasCreateClip: onCreateClipPress !== undefined,
        hasPip: onPipPress !== undefined,
        hasPlaybackRate: onPlaybackRateChange !== undefined,
        hasRefresh: onRefresh !== undefined,
        hasShare: onSharePress !== undefined,
        hasSleepTimer: onSleepTimerPress !== undefined,
        pipActive,
        playbackRate,
        sleepTimerActive,
      }),
    [
      onCreateClipPress,
      onPipPress,
      onPlaybackRateChange,
      onRefresh,
      onSharePress,
      onSleepTimerPress,
      pipActive,
      playbackRate,
      sleepTimerActive,
    ],
  );

  const handleAction = useCallback(
    ({ nativeEvent }: NativeActionEvent) => {
      const rate = parsePlaybackRateActionId(nativeEvent.event);

      if (rate !== undefined) {
        onPlaybackRateChange?.(rate);
        return;
      }

      switch (nativeEvent.event) {
        case 'refresh':
          onRefresh?.();
          return;
        case 'pip':
          onPipPress?.();
          return;
        case 'create-clip':
          onCreateClipPress?.();
          return;
        case 'sleep-timer':
          onSleepTimerPress?.();
          return;
        case 'share':
          onSharePress?.();
          return;
      }
    },
    [
      onCreateClipPress,
      onPipPress,
      onPlaybackRateChange,
      onRefresh,
      onSharePress,
      onSleepTimerPress,
    ],
  );

  return { actions, handleAction };
}
