import { Platform } from 'react-native';
import type { ComponentProps } from 'react';

import { ControlsOverlay } from './ControlsOverlay';
import { DebugErrorOverlay } from './DebugErrorOverlay';
import { StandaloneOverlayBackButton } from './StandaloneOverlayBackButton';
import { TouchBlockOverlay } from './TouchBlockOverlay';
import type { PlayerHttpError } from './types';
import { PIP_ENABLED } from './util/pipFeature';

interface StreamPlayerOverlayStackProps {
  clip: string | undefined;
  controlsOpacity: ComponentProps<typeof ControlsOverlay>['opacity'];
  controlsVisible: boolean;
  isLandscape: boolean;
  isVod: boolean;
  lastHttpError: PlayerHttpError | null;
  muted: boolean;
  onBackPress: ComponentProps<typeof ControlsOverlay>['onBackPress'];
  onCreateClipPress: ComponentProps<
    typeof ControlsOverlay
  >['onCreateClipPress'];
  onDismissHttpError: () => void;
  onMutePress: () => void;
  onPlayPausePress: () => void;
  onRefresh: (() => void) | undefined;
  onSharePress: ComponentProps<typeof ControlsOverlay>['onSharePress'];
  onSleepTimerPress: ComponentProps<
    typeof ControlsOverlay
  >['onSleepTimerPress'];
  onVideoAreaLayout: ComponentProps<typeof TouchBlockOverlay>['onLayout'];
  paused: boolean;
  pipActive: boolean;
  showNativeControls: boolean;
  showStandaloneBackButton: boolean;
  sleepTimerActive: ComponentProps<typeof ControlsOverlay>['sleepTimerActive'];
  streamInfo: ComponentProps<typeof ControlsOverlay>['streamInfo'];
  togglePictureInPicture: () => void;
  videoTapGesture: ComponentProps<typeof TouchBlockOverlay>['gesture'];
  vodControls: ComponentProps<typeof ControlsOverlay>['vodControls'];
}

export function StreamPlayerOverlayStack({
  clip,
  controlsOpacity,
  controlsVisible,
  isLandscape,
  isVod,
  lastHttpError,
  muted,
  onBackPress,
  onCreateClipPress,
  onDismissHttpError,
  onMutePress,
  onPlayPausePress,
  onRefresh,
  onSharePress,
  onSleepTimerPress,
  onVideoAreaLayout,
  paused,
  pipActive,
  showNativeControls,
  showStandaloneBackButton,
  sleepTimerActive,
  streamInfo,
  togglePictureInPicture,
  videoTapGesture,
  vodControls,
}: StreamPlayerOverlayStackProps) {
  return (
    <>
      {showNativeControls && (
        <TouchBlockOverlay
          gesture={videoTapGesture}
          onLayout={onVideoAreaLayout}
        />
      )}

      {showStandaloneBackButton && onBackPress && (
        <StandaloneOverlayBackButton
          isLandscape={isLandscape}
          onPress={onBackPress}
        />
      )}

      {__DEV__ && lastHttpError && (
        <DebugErrorOverlay
          error={lastHttpError}
          onDismiss={onDismissHttpError}
        />
      )}

      {showNativeControls && (
        <ControlsOverlay
          {...{
            isLandscape,
            isVisible: controlsVisible,
            isVod,
            muted,
            opacity: controlsOpacity,
            onBackPress,
            onMutePress,
            onPlayPausePress,
            onCreateClipPress,
            onPipPress:
              PIP_ENABLED && Platform.OS === 'ios' && !clip
                ? togglePictureInPicture
                : undefined,
            onRefresh,
            onSharePress,
            onSleepTimerPress,
            paused,
            pipActive,
            sleepTimerActive,
            streamInfo,
            vodControls,
          }}
        />
      )}
    </>
  );
}
