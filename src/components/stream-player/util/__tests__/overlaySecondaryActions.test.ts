import type { MenuAction } from '@expo/ui/community/menu';

import { buildOverlaySecondaryActions } from '../overlaySecondaryActions';

function createHandlers() {
  return {
    onCreateClipPress: jest.fn(),
    onPipPress: jest.fn(),
    onPlaybackRateChange: jest.fn(),
    onRefresh: jest.fn(),
    onSharePress: jest.fn(),
    onSleepTimerPress: jest.fn(),
  };
}

function callsOf(handlers: ReturnType<typeof createHandlers>) {
  return {
    onCreateClipPress: handlers.onCreateClipPress.mock.calls,
    onPipPress: handlers.onPipPress.mock.calls,
    onPlaybackRateChange: handlers.onPlaybackRateChange.mock.calls,
    onRefresh: handlers.onRefresh.mock.calls,
    onSharePress: handlers.onSharePress.mock.calls,
    onSleepTimerPress: handlers.onSleepTimerPress.mock.calls,
  };
}

const NO_CALLS = {
  onCreateClipPress: [],
  onPipPress: [],
  onPlaybackRateChange: [],
  onRefresh: [],
  onSharePress: [],
  onSleepTimerPress: [],
};

function select(id: string) {
  const handlers = createHandlers();

  buildOverlaySecondaryActions({ ...handlers, playbackRate: 1 }).select(id);

  return callsOf(handlers);
}

describe('buildOverlaySecondaryActions', () => {
  describe('actions', () => {
    test('no handlers', () => {
      expect(buildOverlaySecondaryActions({}).actions).toEqual<MenuAction[]>(
        [],
      );
    });

    test('a rate with no rate handler', () => {
      expect(buildOverlaySecondaryActions({ playbackRate: 1 }).actions).toEqual<
        MenuAction[]
      >([]);
    });

    test('every handler, with picture in picture and the sleep timer on', () => {
      const { actions } = buildOverlaySecondaryActions({
        ...createHandlers(),
        pipActive: true,
        playbackRate: 1.5,
        sleepTimerActive: true,
      });

      expect(actions).toEqual<MenuAction[]>([
        { id: 'refresh', title: 'Refresh', image: 'arrow.clockwise' },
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

    test('a measured delay shows as an entry that cannot be pressed', () => {
      expect(
        buildOverlaySecondaryActions({ delaySeconds: 12 }).actions,
      ).toEqual<MenuAction[]>([
        {
          id: 'delay',
          title: '12s behind live',
          image: 'clock',
          attributes: { disabled: true },
        },
      ]);
    });

    test('picture in picture and the sleep timer off', () => {
      const { actions } = buildOverlaySecondaryActions({
        onPipPress: jest.fn(),
        onSleepTimerPress: jest.fn(),
        pipActive: false,
        sleepTimerActive: false,
      });

      expect(actions).toEqual<MenuAction[]>([
        { id: 'pip', title: 'Picture in Picture', image: 'pip' },
        { id: 'sleep-timer', title: 'Sleep timer', image: 'moon.zzz' },
      ]);
    });

    test('a rate handler with no rate, as for a live stream', () => {
      const { actions } = buildOverlaySecondaryActions({
        onPlaybackRateChange: jest.fn(),
      });

      expect(actions).toEqual<MenuAction[]>([]);
    });
  });

  describe('select', () => {
    test('a speed entry', () => {
      expect(select('speed-2')).toEqual({
        ...NO_CALLS,
        onPlaybackRateChange: [[2]],
      });
    });

    test('a speed the menu does not offer', () => {
      expect(select('speed-9')).toEqual(NO_CALLS);
    });

    test('refresh', () => {
      expect(select('refresh')).toEqual({ ...NO_CALLS, onRefresh: [[]] });
    });

    test('picture in picture', () => {
      expect(select('pip')).toEqual({ ...NO_CALLS, onPipPress: [[]] });
    });

    test('create clip', () => {
      expect(select('create-clip')).toEqual({
        ...NO_CALLS,
        onCreateClipPress: [[]],
      });
    });

    test('sleep timer', () => {
      expect(select('sleep-timer')).toEqual({
        ...NO_CALLS,
        onSleepTimerPress: [[]],
      });
    });

    test('share', () => {
      expect(select('share')).toEqual({ ...NO_CALLS, onSharePress: [[]] });
    });

    test('an unknown entry', () => {
      expect(select('download')).toEqual(NO_CALLS);
    });
  });
});
