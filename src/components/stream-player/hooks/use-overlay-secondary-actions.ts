import { useCallback, useMemo } from 'react';

import type { MenuAction, NativeActionEvent } from '@expo/ui/community/menu';

import { VOD_PLAYBACK_RATES, type VodPlaybackRate } from '../constants';

const SPEED_ACTION_PREFIX = 'speed-';

function withOnState(
  action: MenuAction,
  isOn: boolean | undefined,
): MenuAction {
  return isOn ? { ...action, state: 'on' } : action;
}

function formatPlaybackRate(rate: VodPlaybackRate): string {
  return rate === 1 ? 'Normal' : `${rate}x`;
}

function buildSpeedAction(playbackRate: VodPlaybackRate): MenuAction {
  return {
    id: 'speed',
    title: 'Speed',
    image: 'speedometer',
    subactions: VOD_PLAYBACK_RATES.map(rate =>
      withOnState(
        {
          id: `${SPEED_ACTION_PREFIX}${rate}`,
          title: formatPlaybackRate(rate),
        },
        rate === playbackRate,
      ),
    ),
  };
}

function parseSpeedAction(id: string): VodPlaybackRate | undefined {
  if (!id.startsWith(SPEED_ACTION_PREFIX)) {
    return undefined;
  }

  const rate = Number(id.slice(SPEED_ACTION_PREFIX.length));

  return VOD_PLAYBACK_RATES.find(candidate => candidate === rate);
}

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

/**
 * Builds the "More" menu of the player overlay and routes its presses.
 */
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
  const actions = useMemo(() => {
    const list: MenuAction[] = [];

    if (onRefresh) {
      list.push({ id: 'refresh', title: 'Refresh', image: 'arrow.clockwise' });
    }

    if (onPlaybackRateChange && playbackRate !== undefined) {
      list.push(buildSpeedAction(playbackRate));
    }

    if (onPipPress) {
      list.push(
        withOnState(
          { id: 'pip', title: 'Picture in Picture', image: 'pip' },
          pipActive,
        ),
      );
    }

    if (onCreateClipPress) {
      list.push({ id: 'create-clip', title: 'Create clip', image: 'scissors' });
    }

    if (onSleepTimerPress) {
      list.push(
        withOnState(
          { id: 'sleep-timer', title: 'Sleep timer', image: 'moon.zzz' },
          sleepTimerActive,
        ),
      );
    }

    if (onSharePress) {
      list.push({ id: 'share', title: 'Share', image: 'square.and.arrow.up' });
    }

    return list;
  }, [
    onCreateClipPress,
    onPipPress,
    onPlaybackRateChange,
    onRefresh,
    onSharePress,
    onSleepTimerPress,
    pipActive,
    playbackRate,
    sleepTimerActive,
  ]);

  const handleAction = useCallback(
    ({ nativeEvent }: NativeActionEvent) => {
      const rate = parseSpeedAction(nativeEvent.event);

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
