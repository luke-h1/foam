import { type RefObject, useCallback, useRef } from 'react';

import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';

import type { StreamPlayerRef } from '@app/components/stream-player/types';
import { useOnAppStateChange } from '@app/hooks/use-on-app-state-change';
import { lockPortrait } from '@app/utils/device/lockPortrait';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

import { resolvePlayerAppStateAction } from '../util/resolvePlayerAppStateAction';
import { shouldKeepPlayingInBackground } from '../util/shouldKeepPlayingInBackground';

interface UseStreamPlayerScreenLifecycleOptions {
  backgroundAudioTitle: string;
  keepAwakeTag: string;
  streamPlayerRef: RefObject<StreamPlayerRef | null>;

  onBlur?: () => void;
}

export function useStreamPlayerScreenLifecycle({
  backgroundAudioTitle,
  keepAwakeTag,
  onBlur,
  streamPlayerRef,
}: UseStreamPlayerScreenLifecycleOptions) {
  const wasPlayingBeforeBackgroundRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      void ScreenOrientation.unlockAsync();
      void activateKeepAwakeAsync(keepAwakeTag);

      BackgroundAudio.setKeepMediaPlayingWhenHidden(
        shouldKeepPlayingInBackground(),
      );

      streamPlayerRef.current?.play();

      return () => {
        BackgroundAudio.stop();
        BackgroundAudio.setKeepMediaPlayingWhenHidden(false);
        void deactivateKeepAwake(keepAwakeTag);
        lockPortrait();
        streamPlayerRef.current?.pause();
        onBlur?.();
      };
    }, [keepAwakeTag, onBlur, streamPlayerRef]),
  );

  useOnAppStateChange(transition => {
    if (transition.current === 'active') {
      BackgroundAudio.stop();
    }

    const player = streamPlayerRef.current;

    if (!player) {
      return;
    }

    if (player.isPictureInPicture()) {
      wasPlayingBeforeBackgroundRef.current = false;
      return;
    }

    const keepPlayingInBackground = shouldKeepPlayingInBackground();

    const { capturePlayState, pausePlayer, resumePlayer } =
      resolvePlayerAppStateAction(transition, keepPlayingInBackground);

    if (capturePlayState) {
      wasPlayingBeforeBackgroundRef.current =
        player.hasStartedPlaying() && !player.getPaused();
    }

    if (
      keepPlayingInBackground &&
      transition.current === 'background' &&
      wasPlayingBeforeBackgroundRef.current
    ) {
      BackgroundAudio.start(backgroundAudioTitle);
    }

    if (pausePlayer) {
      player.pause();
    }

    if (resumePlayer && wasPlayingBeforeBackgroundRef.current) {
      player.play();
    }

    if (resumePlayer) {
      wasPlayingBeforeBackgroundRef.current = false;
    }
  });

  const onPlaybackEnded = useCallback(() => {
    wasPlayingBeforeBackgroundRef.current = false;
    BackgroundAudio.stop();
  }, []);

  return { onPlaybackEnded };
}
