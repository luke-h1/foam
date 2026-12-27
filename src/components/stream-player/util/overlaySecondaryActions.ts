import type { MenuAction } from '@expo/ui/community/menu';

import { VOD_PLAYBACK_RATES, type VodPlaybackRate } from '../constants';

export interface OverlaySecondaryActionsOptions {
  delaySeconds?: number | null;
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

interface OverlaySecondaryActions {
  actions: MenuAction[];
  select: (id: string) => void;
}

interface SelectableMenuAction extends MenuAction {
  id: string;
}

function withOnState<T extends MenuAction>(
  action: T,
  isOn: boolean | undefined,
): T {
  return isOn ? { ...action, state: 'on' } : action;
}

function formatPlaybackRate(rate: VodPlaybackRate): string {
  return rate === 1 ? 'Normal' : `${rate}x`;
}

export function buildOverlaySecondaryActions({
  delaySeconds,
  onCreateClipPress,
  onPipPress,
  onPlaybackRateChange,
  onRefresh,
  onSharePress,
  onSleepTimerPress,
  pipActive,
  playbackRate,
  sleepTimerActive,
}: OverlaySecondaryActionsOptions): OverlaySecondaryActions {
  const actions: MenuAction[] = [];
  const handlers = new Map<string, () => void>();

  const add = (
    action: SelectableMenuAction,
    onSelect: (() => void) | undefined,
  ) => {
    if (!onSelect) {
      return;
    }

    actions.push(action);
    handlers.set(action.id, onSelect);
  };

  add({ id: 'refresh', title: 'Refresh', image: 'arrow.clockwise' }, onRefresh);

  if (onPlaybackRateChange && playbackRate !== undefined) {
    const subactions: MenuAction[] = [];

    for (const rate of VOD_PLAYBACK_RATES) {
      const id = `speed-${rate}`;

      subactions.push(
        withOnState(
          { id, title: formatPlaybackRate(rate) },
          rate === playbackRate,
        ),
      );

      handlers.set(id, () => onPlaybackRateChange(rate));
    }

    actions.push({
      id: 'speed',
      title: 'Speed',
      image: 'speedometer',
      subactions,
    });
  }

  add(
    withOnState(
      { id: 'pip', title: 'Picture in Picture', image: 'pip' },
      pipActive,
    ),
    onPipPress,
  );

  add(
    { id: 'create-clip', title: 'Create clip', image: 'scissors' },
    onCreateClipPress,
  );

  add(
    withOnState(
      { id: 'sleep-timer', title: 'Sleep timer', image: 'moon.zzz' },
      sleepTimerActive,
    ),
    onSleepTimerPress,
  );

  add(
    { id: 'share', title: 'Share', image: 'square.and.arrow.up' },
    onSharePress,
  );

  if (delaySeconds != null) {
    actions.push({
      id: 'delay',
      title: `${delaySeconds}s behind live`,
      image: 'clock',
      attributes: { disabled: true },
    });
  }

  return {
    actions,
    select: id => {
      handlers.get(id)?.();
    },
  };
}
