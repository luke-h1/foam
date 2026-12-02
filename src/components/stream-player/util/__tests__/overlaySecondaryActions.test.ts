import type { MenuAction } from '@expo/ui/community/menu';

import {
  buildOverlaySecondaryActions,
  type BuildOverlaySecondaryActionsOptions,
  parsePlaybackRateActionId,
} from '../overlaySecondaryActions';

const NO_ACTIONS: BuildOverlaySecondaryActionsOptions = {
  hasCreateClip: false,
  hasPip: false,
  hasPlaybackRate: false,
  hasRefresh: false,
  hasShare: false,
  hasSleepTimer: false,
};

describe('buildOverlaySecondaryActions', () => {
  test('no handlers', () => {
    expect(buildOverlaySecondaryActions(NO_ACTIONS)).toEqual<MenuAction[]>([]);
  });

  test('every handler, with picture in picture and the sleep timer on', () => {
    const state: BuildOverlaySecondaryActionsOptions = {
      hasCreateClip: true,
      hasPip: true,
      hasPlaybackRate: true,
      hasRefresh: true,
      hasShare: true,
      hasSleepTimer: true,
      pipActive: true,
      playbackRate: 1,
      sleepTimerActive: true,
    };

    expect(buildOverlaySecondaryActions(state)).toEqual<MenuAction[]>([
      { id: 'refresh', title: 'Refresh', image: 'arrow.clockwise' },
      {
        id: 'speed',
        title: 'Speed',
        image: 'speedometer',
        subactions: [
          { id: 'speed-0.5', title: '0.5x' },
          { id: 'speed-0.75', title: '0.75x' },
          { id: 'speed-1', title: 'Normal', state: 'on' },
          { id: 'speed-1.25', title: '1.25x' },
          { id: 'speed-1.5', title: '1.5x' },
          { id: 'speed-2', title: '2x' },
        ],
      },
      { id: 'pip', title: 'Picture in Picture', image: 'pip', state: 'on' },
      { id: 'create-clip', title: 'Create clip', image: 'scissors' },
      {
        id: 'sleep-timer',
        title: 'Sleep timer',
        image: 'moon.zzz',
        state: 'on',
      },
      { id: 'share', title: 'Share', image: 'square.and.arrow.up' },
    ]);
  });

  test('picture in picture off', () => {
    const state: BuildOverlaySecondaryActionsOptions = {
      ...NO_ACTIONS,
      hasPip: true,
      pipActive: false,
    };

    expect(buildOverlaySecondaryActions(state)).toEqual<MenuAction[]>([
      { id: 'pip', title: 'Picture in Picture', image: 'pip' },
    ]);
  });

  test('sleep timer off', () => {
    const state: BuildOverlaySecondaryActionsOptions = {
      ...NO_ACTIONS,
      hasSleepTimer: true,
      sleepTimerActive: false,
    };

    expect(buildOverlaySecondaryActions(state)).toEqual<MenuAction[]>([
      { id: 'sleep-timer', title: 'Sleep timer', image: 'moon.zzz' },
    ]);
  });

  test('a rate other than normal', () => {
    const state: BuildOverlaySecondaryActionsOptions = {
      ...NO_ACTIONS,
      hasPlaybackRate: true,
      playbackRate: 1.5,
    };

    expect(buildOverlaySecondaryActions(state)).toEqual<MenuAction[]>([
      {
        id: 'speed',
        title: 'Speed',
        image: 'speedometer',
        subactions: [
          { id: 'speed-0.5', title: '0.5x' },
          { id: 'speed-0.75', title: '0.75x' },
          { id: 'speed-1', title: 'Normal' },
          { id: 'speed-1.25', title: '1.25x' },
          { id: 'speed-1.5', title: '1.5x', state: 'on' },
          { id: 'speed-2', title: '2x' },
        ],
      },
    ]);
  });

  test('a rate handler with no rate, as for a live stream', () => {
    const state: BuildOverlaySecondaryActionsOptions = {
      ...NO_ACTIONS,
      hasPlaybackRate: true,
    };

    expect(buildOverlaySecondaryActions(state)).toEqual<MenuAction[]>([]);
  });

  test('a rate with no rate handler', () => {
    const state: BuildOverlaySecondaryActionsOptions = {
      ...NO_ACTIONS,
      playbackRate: 1,
    };

    expect(buildOverlaySecondaryActions(state)).toEqual<MenuAction[]>([]);
  });
});

describe('parsePlaybackRateActionId', () => {
  test('the slowest rate', () => {
    expect(parsePlaybackRateActionId('speed-0.5')).toEqual(0.5);
  });

  test('the fastest rate', () => {
    expect(parsePlaybackRateActionId('speed-2')).toEqual(2);
  });

  test('normal speed', () => {
    expect(parsePlaybackRateActionId('speed-1')).toEqual(1);
  });

  test('a rate just past the fastest', () => {
    expect(parsePlaybackRateActionId('speed-2.25')).toEqual(undefined);
  });

  test('a rate just below the slowest', () => {
    expect(parsePlaybackRateActionId('speed-0.25')).toEqual(undefined);
  });

  test('the prefix with no rate', () => {
    expect(parsePlaybackRateActionId('speed-')).toEqual(undefined);
  });

  test('a rate that is not a number', () => {
    expect(parsePlaybackRateActionId('speed-fast')).toEqual(undefined);
  });

  test('another action', () => {
    expect(parsePlaybackRateActionId('refresh')).toEqual(undefined);
  });

  test('an empty id', () => {
    expect(parsePlaybackRateActionId('')).toEqual(undefined);
  });
});
