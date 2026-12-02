import type { MenuAction } from '@expo/ui/community/menu';
import { renderHook } from '@testing-library/react-native';

import {
  useOverlaySecondaryActions,
  type UseOverlaySecondaryActionsOptions,
} from '../use-overlay-secondary-actions';

function setup() {
  const handlers = {
    onCreateClipPress: jest.fn(),
    onPipPress: jest.fn(),
    onPlaybackRateChange: jest.fn(),
    onRefresh: jest.fn(),
    onSharePress: jest.fn(),
    onSleepTimerPress: jest.fn(),
  };

  const options: UseOverlaySecondaryActionsOptions = {
    ...handlers,
    playbackRate: 1,
  };

  const { result } = renderHook(() => useOverlaySecondaryActions(options));

  const press = (event: string) => {
    result.current.handleAction({ nativeEvent: { event } });
  };

  const calls = () => ({
    onCreateClipPress: handlers.onCreateClipPress.mock.calls,
    onPipPress: handlers.onPipPress.mock.calls,
    onPlaybackRateChange: handlers.onPlaybackRateChange.mock.calls,
    onRefresh: handlers.onRefresh.mock.calls,
    onSharePress: handlers.onSharePress.mock.calls,
    onSleepTimerPress: handlers.onSleepTimerPress.mock.calls,
  });

  return { calls, press };
}

const NO_CALLS = {
  onCreateClipPress: [],
  onPipPress: [],
  onPlaybackRateChange: [],
  onRefresh: [],
  onSharePress: [],
  onSleepTimerPress: [],
};

describe('useOverlaySecondaryActions', () => {
  describe('actions', () => {
    test('lists an entry for each handler it gets', () => {
      const { result } = renderHook(() =>
        useOverlaySecondaryActions({
          onCreateClipPress: jest.fn(),
          onPipPress: jest.fn(),
          onPlaybackRateChange: jest.fn(),
          onRefresh: jest.fn(),
          onSharePress: jest.fn(),
          onSleepTimerPress: jest.fn(),
          pipActive: true,
          playbackRate: 1.5,
          sleepTimerActive: true,
        }),
      );

      expect(result.current.actions).toEqual<MenuAction[]>([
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

    test('leaves out the entries whose handler is missing', () => {
      const { result } = renderHook(() =>
        useOverlaySecondaryActions({
          onRefresh: jest.fn(),
          onSharePress: jest.fn(),
          pipActive: true,
          playbackRate: 1.5,
        }),
      );

      expect(result.current.actions).toEqual<MenuAction[]>([
        { id: 'refresh', title: 'Refresh', image: 'arrow.clockwise' },
        { id: 'share', title: 'Share', image: 'square.and.arrow.up' },
      ]);
    });
  });

  describe('handleAction', () => {
    test('a speed entry', () => {
      const { calls, press } = setup();

      press('speed-2');

      expect(calls()).toEqual({ ...NO_CALLS, onPlaybackRateChange: [[2]] });
    });

    test('a speed entry for a rate the menu does not offer', () => {
      const { calls, press } = setup();

      press('speed-9');

      expect(calls()).toEqual(NO_CALLS);
    });

    test('refresh', () => {
      const { calls, press } = setup();

      press('refresh');

      expect(calls()).toEqual({ ...NO_CALLS, onRefresh: [[]] });
    });

    test('picture in picture', () => {
      const { calls, press } = setup();

      press('pip');

      expect(calls()).toEqual({ ...NO_CALLS, onPipPress: [[]] });
    });

    test('create clip', () => {
      const { calls, press } = setup();

      press('create-clip');

      expect(calls()).toEqual({ ...NO_CALLS, onCreateClipPress: [[]] });
    });

    test('sleep timer', () => {
      const { calls, press } = setup();

      press('sleep-timer');

      expect(calls()).toEqual({ ...NO_CALLS, onSleepTimerPress: [[]] });
    });

    test('share', () => {
      const { calls, press } = setup();

      press('share');

      expect(calls()).toEqual({ ...NO_CALLS, onSharePress: [[]] });
    });

    test('an unknown entry', () => {
      const { calls, press } = setup();

      press('download');

      expect(calls()).toEqual(NO_CALLS);
    });

    test('an entry whose handler is missing', () => {
      const { result } = renderHook(() => useOverlaySecondaryActions({}));

      expect(() => {
        result.current.handleAction({ nativeEvent: { event: 'share' } });
      }).not.toThrow();
    });
  });
});
