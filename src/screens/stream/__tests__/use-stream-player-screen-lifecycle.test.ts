import { createRef } from 'react';

import { act, renderHook } from '@testing-library/react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as ScreenOrientation from 'expo-screen-orientation';

import type { StreamPlayerRef } from '@app/components/stream-player/types';
import type { AppStateTransition } from '@app/utils/app-state/appStateTransitions';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

import { useStreamPlayerScreenLifecycle } from '../hooks/use-stream-player-screen-lifecycle';

jest.mock('@modules/background-audio/src/BackgroundAudioModule', () => ({
  __esModule: true,
  default: { start: jest.fn(), stop: jest.fn() },
}));

let emitTransition: (transition: AppStateTransition) => void = () => {};

jest.mock('@app/hooks/use-on-app-state-change', () => ({
  useOnAppStateChange: (
    onTransition: (transition: AppStateTransition) => void,
  ) => {
    emitTransition = onTransition;
  },
}));

jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-screen-orientation', () => ({
  OrientationLock: { PORTRAIT_UP: 'PORTRAIT_UP' },
  lockAsync: jest.fn(() => Promise.resolve()),
  unlockAsync: jest.fn(() => Promise.resolve()),
}));

function createPlayer() {
  return {
    getPaused: jest.fn(() => false),
    hasStartedPlaying: jest.fn(() => true),
    isPictureInPicture: jest.fn(() => false),
    pause: jest.fn(),
    play: jest.fn(),
    releaseMedia: jest.fn(),
    syncToLive: jest.fn(),
  } satisfies StreamPlayerRef;
}

describe('useStreamPlayerScreenLifecycle', () => {
  test('unlocks rotation and keeps the screen awake while focused, then pauses and locks portrait on blur', () => {
    const player = createPlayer();
    const onBlur = jest.fn();

    const { unmount } = renderHook(() =>
      useStreamPlayerScreenLifecycle({
        backgroundAudioTitle: 'Foam',
        keepAwakeTag: 'vod-player',
        onBlur,
        streamPlayerRef: { current: player },
      }),
    );

    expect(ScreenOrientation.unlockAsync).toHaveBeenCalledTimes(1);

    expect(jest.mocked(activateKeepAwakeAsync).mock.calls).toEqual([
      ['vod-player'],
    ]);

    unmount();

    expect(player.pause).toHaveBeenCalledTimes(1);

    expect(jest.mocked(ScreenOrientation.lockAsync).mock.calls).toEqual([
      ['PORTRAIT_UP'],
    ]);

    expect(jest.mocked(deactivateKeepAwake).mock.calls).toEqual([
      ['vod-player'],
    ]);

    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  function renderLifecycle(player: ReturnType<typeof createPlayer>) {
    return renderHook(() =>
      useStreamPlayerScreenLifecycle({
        backgroundAudioTitle: 'sodapoppin',
        keepAwakeTag: 'vod-player',
        streamPlayerRef: { current: player },
      }),
    );
  }

  function backgroundThenReturn() {
    act(() => emitTransition({ previous: 'active', current: 'background' }));
    act(() => emitTransition({ previous: 'background', current: 'active' }));
  }

  test('resumes playback on return when it was playing before the app left', () => {
    const player = createPlayer();
    renderLifecycle(player);
    player.play.mockClear();

    backgroundThenReturn();

    expect(player.pause).toHaveBeenCalledTimes(1);

    expect(player.play).toHaveBeenCalledTimes(1);
  });

  test('does not treat autoplay intent as playback before the player has started', () => {
    const player = createPlayer();
    player.hasStartedPlaying.mockReturnValue(false);
    renderLifecycle(player);
    player.play.mockClear();

    backgroundThenReturn();

    expect(player.play).not.toHaveBeenCalled();
  });

  test('stops background audio on return to the app even after the player is gone', () => {
    const streamPlayerRef = createRef<StreamPlayerRef>();
    streamPlayerRef.current = createPlayer();

    renderHook(() =>
      useStreamPlayerScreenLifecycle({
        backgroundAudioTitle: 'sodapoppin',
        keepAwakeTag: 'live-stream',
        streamPlayerRef,
      }),
    );

    streamPlayerRef.current = null;
    act(() => emitTransition({ previous: 'background', current: 'active' }));

    expect(BackgroundAudio.stop).toHaveBeenCalledTimes(1);
  });

  test('stops background audio when playback ends', () => {
    const { result } = renderLifecycle(createPlayer());

    act(() => result.current.onPlaybackEnded());

    expect(BackgroundAudio.stop).toHaveBeenCalledTimes(1);
  });
});
