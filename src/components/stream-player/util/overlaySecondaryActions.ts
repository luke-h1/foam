import type { MenuAction } from '@expo/ui/community/menu';

import { VOD_PLAYBACK_RATES, type VodPlaybackRate } from '../constants';

const PLAYBACK_RATE_ACTION_ID_PREFIX = 'speed-';

export interface BuildOverlaySecondaryActionsOptions {
  hasCreateClip: boolean;
  hasPip: boolean;
  hasPlaybackRate: boolean;
  hasRefresh: boolean;
  hasShare: boolean;
  hasSleepTimer: boolean;
  pipActive?: boolean;
  playbackRate?: VodPlaybackRate;
  sleepTimerActive?: boolean;
}

function withOnState(
  action: MenuAction,
  isOn: boolean | undefined,
): MenuAction {
  return isOn ? { ...action, state: 'on' } : action;
}

function formatPlaybackRate(rate: VodPlaybackRate): string {
  return rate === 1 ? 'Normal' : `${rate}x`;
}

function buildPlaybackRateMenuAction(
  playbackRate: VodPlaybackRate,
): MenuAction {
  return {
    id: 'speed',
    title: 'Speed',
    image: 'speedometer',
    subactions: VOD_PLAYBACK_RATES.map(rate =>
      withOnState(
        {
          id: `${PLAYBACK_RATE_ACTION_ID_PREFIX}${rate}`,
          title: formatPlaybackRate(rate),
        },
        rate === playbackRate,
      ),
    ),
  };
}

export function parsePlaybackRateActionId(
  id: string,
): VodPlaybackRate | undefined {
  if (!id.startsWith(PLAYBACK_RATE_ACTION_ID_PREFIX)) {
    return undefined;
  }

  const rate = Number(id.slice(PLAYBACK_RATE_ACTION_ID_PREFIX.length));

  return VOD_PLAYBACK_RATES.find(candidate => candidate === rate);
}

export function buildOverlaySecondaryActions({
  hasCreateClip,
  hasPip,
  hasPlaybackRate,
  hasRefresh,
  hasShare,
  hasSleepTimer,
  pipActive,
  playbackRate,
  sleepTimerActive,
}: BuildOverlaySecondaryActionsOptions): MenuAction[] {
  const actions: MenuAction[] = [];

  if (hasRefresh) {
    actions.push({ id: 'refresh', title: 'Refresh', image: 'arrow.clockwise' });
  }

  if (hasPlaybackRate && playbackRate !== undefined) {
    actions.push(buildPlaybackRateMenuAction(playbackRate));
  }

  if (hasPip) {
    actions.push(
      withOnState(
        { id: 'pip', title: 'Picture in Picture', image: 'pip' },
        pipActive,
      ),
    );
  }

  if (hasCreateClip) {
    actions.push({
      id: 'create-clip',
      title: 'Create clip',
      image: 'scissors',
    });
  }

  if (hasSleepTimer) {
    actions.push(
      withOnState(
        { id: 'sleep-timer', title: 'Sleep timer', image: 'moon.zzz' },
        sleepTimerActive,
      ),
    );
  }

  if (hasShare) {
    actions.push({ id: 'share', title: 'Share', image: 'square.and.arrow.up' });
  }

  return actions;
}
