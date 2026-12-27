import { createRef } from 'react';

import { act, renderHook } from '@testing-library/react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as ScreenOrientation from 'expo-screen-orientation';

import type { StreamPlayerRef } from '@app/components/stream-player/types';
import type { AppStateTransition } from '@app/utils/app-state/appStateTransitions';
import type {
  BackgroundAudioOptions,
  BackgroundAudioRemoteCommandEvent,
} from '@modules/background-audio/src/BackgroundAudio.types';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

import { useStreamPlayerScreenLifecycle } from '../hooks/use-stream-player-screen-lifecycle';
import { shouldKeepPlayingInBackground } from '../util/shouldKeepPlayingInBackground';

let mockEmitRemoteCommand: (
  event: BackgroundAudioRemoteCommandEvent,
) => void = () => {};

const mockRemoveRemoteCommandListener = jest.fn();

jest.mock('@modules/background-audio/src/BackgroundAudioModule', () => ({
  __esModule: true,
  default: {
    addListener: jest.fn(
      (
        _eventName: string,
        listener: (event: BackgroundAudioRemoteCommandEvent) => void,
      ) => {
        mockEmitRemoteCommand = listener;
        return { remove: mockRemoveRemoteCommandListener };
      },
    ),
    isAvailable: true,
    setKeepMediaPlayingWhenHidden: jest.fn(),
    setPlaying: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  },
}));

const sodapoppinAudio: BackgroundAudioOptions = {
  artworkUrl: 'https://example.com/sodapoppin.png',
  isLive: true,
  subtitle: 'chatting',
  title: 'sodapoppin',
};

let mockEmitTransition: (transition: AppStateTransition) => void = () => {};

jest.mock('@app/hooks/use-on-app-state-change', () => ({
  useOnAppStateChange: (
    onTransition: (transition: AppStateTransition) => void,
  ) => {
    mockEmitTransition = onTransition;
  },
}));

jest.mock('../util/shouldKeepPlayingInBackground', () => ({
  shouldKeepPlayingInBackground: jest.fn(() => false),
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
    getContainerTag: jest.fn(() => 42),
    getMuted: jest.fn(() => false),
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
        backgroundAudioOptions: { isLive: false, title: 'Foam' },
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
        backgroundAudioOptions: sodapoppinAudio,
        keepAwakeTag: 'vod-player',
        streamPlayerRef: { current: player },
      }),
    );
  }

  function backgroundThenReturn() {
    act(() =>
      mockEmitTransition({ previous: 'active', current: 'background' }),
    );
    act(() =>
      mockEmitTransition({ previous: 'background', current: 'active' }),
    );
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
        backgroundAudioOptions: sodapoppinAudio,
        keepAwakeTag: 'live-stream',
        streamPlayerRef,
      }),
    );

    streamPlayerRef.current = null;
    act(() =>
      mockEmitTransition({ previous: 'background', current: 'active' }),
    );

    expect(BackgroundAudio.stop).toHaveBeenCalledTimes(1);
  });

  test('stops background audio when playback ends', () => {
    const { result } = renderLifecycle(createPlayer());

    act(() => result.current.onPlaybackEnded());

    expect(BackgroundAudio.stop).toHaveBeenCalledTimes(1);
  });

  describe('with background audio on', () => {
    beforeEach(() => {
      jest.mocked(shouldKeepPlayingInBackground).mockReturnValue(true);
    });

    afterEach(() => {
      jest.mocked(shouldKeepPlayingInBackground).mockReturnValue(false);
    });

    test('starts the service and keeps playing when the app goes to the background', () => {
      const player = createPlayer();
      renderLifecycle(player);

      act(() =>
        mockEmitTransition({ previous: 'active', current: 'background' }),
      );

      expect(jest.mocked(BackgroundAudio.start).mock.calls).toEqual([
        [{ ...sodapoppinAudio, containerTag: 42, isMuted: false }],
      ]);

      expect(player.pause).not.toHaveBeenCalled();
    });

    test('keeps a muted stream muted in the background', () => {
      const player = createPlayer();
      player.getMuted.mockReturnValue(true);
      renderLifecycle(player);

      act(() =>
        mockEmitTransition({ previous: 'active', current: 'background' }),
      );

      expect(jest.mocked(BackgroundAudio.start).mock.calls).toEqual([
        [{ ...sodapoppinAudio, containerTag: 42, isMuted: true }],
      ]);
    });

    test('keeps the player WebView visible while focused and releases it on blur', () => {
      const { unmount } = renderLifecycle(createPlayer());

      unmount();

      expect(
        jest.mocked(BackgroundAudio.setKeepMediaPlayingWhenHidden).mock.calls,
      ).toEqual([[true], [false]]);
    });

    test('does not start the service before playback has started', () => {
      const player = createPlayer();
      player.hasStartedPlaying.mockReturnValue(false);
      renderLifecycle(player);

      act(() =>
        mockEmitTransition({ previous: 'active', current: 'background' }),
      );

      expect(BackgroundAudio.start).not.toHaveBeenCalled();
    });

    test('pauses from the notification and stays paused on return', () => {
      const player = createPlayer();
      renderLifecycle(player);
      player.play.mockClear();

      act(() =>
        mockEmitTransition({ previous: 'active', current: 'background' }),
      );

      act(() => mockEmitRemoteCommand({ command: 'pause' }));

      act(() =>
        mockEmitTransition({ previous: 'background', current: 'active' }),
      );

      expect(player.pause).toHaveBeenCalledTimes(1);

      expect(player.play).not.toHaveBeenCalled();

      expect(jest.mocked(BackgroundAudio.setPlaying).mock.calls).toEqual([
        [false],
      ]);
    });

    test('resumes from the notification', () => {
      const player = createPlayer();
      renderLifecycle(player);
      player.play.mockClear();

      act(() => mockEmitRemoteCommand({ command: 'pause' }));
      act(() => mockEmitRemoteCommand({ command: 'play' }));

      expect(player.play).toHaveBeenCalledTimes(1);

      expect(jest.mocked(BackgroundAudio.setPlaying).mock.calls).toEqual([
        [false],
        [true],
      ]);
    });

    test('stops listening to the notification on blur', () => {
      const { unmount } = renderLifecycle(createPlayer());

      unmount();

      expect(mockRemoveRemoteCommandListener).toHaveBeenCalledTimes(1);
    });

    test('does not restart a VOD that ended in the background', () => {
      const player = createPlayer();
      const { result } = renderLifecycle(player);
      player.play.mockClear();

      act(() =>
        mockEmitTransition({ previous: 'active', current: 'background' }),
      );

      act(() => result.current.onPlaybackEnded());

      act(() =>
        mockEmitTransition({ previous: 'background', current: 'active' }),
      );

      expect(player.play).not.toHaveBeenCalled();
    });
  });
});
