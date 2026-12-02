import type { MenuAction } from '@expo/ui/community/menu';
import { renderHook } from '@testing-library/react-native';

import { useOverlaySecondaryActions } from '../use-overlay-secondary-actions';

describe('useOverlaySecondaryActions', () => {
  test('adds a speed submenu with the current rate checked for a VOD', () => {
    const { result } = renderHook(() =>
      useOverlaySecondaryActions({
        onPlaybackRateChange: jest.fn(),
        onRefresh: jest.fn(),
        playbackRate: 1.5,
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
    ]);
  });

  test('leaves the speed submenu out for a live stream', () => {
    const { result } = renderHook(() =>
      useOverlaySecondaryActions({ onSleepTimerPress: jest.fn() }),
    );

    expect(result.current.actions).toEqual<MenuAction[]>([
      { id: 'sleep-timer', title: 'Sleep timer', image: 'moon.zzz' },
    ]);
  });

  test('routes a speed press to the rate change and other presses to their handlers', () => {
    const onPlaybackRateChange = jest.fn();
    const onSleepTimerPress = jest.fn();

    const { result } = renderHook(() =>
      useOverlaySecondaryActions({
        onPlaybackRateChange,
        onSleepTimerPress,
        playbackRate: 1,
      }),
    );

    result.current.handleAction({ nativeEvent: { event: 'speed-2' } });
    result.current.handleAction({ nativeEvent: { event: 'sleep-timer' } });
    result.current.handleAction({ nativeEvent: { event: 'speed-9' } });

    expect(onPlaybackRateChange.mock.calls).toEqual([[2]]);

    expect(onSleepTimerPress).toHaveBeenCalledTimes(1);
  });
});
