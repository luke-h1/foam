import { Platform } from 'react-native';
import type { ComponentProps } from 'react';

import { ControlsOverlay } from './ControlsOverlay';
import { StandaloneOverlayBackButton } from './StandaloneOverlayBackButton';
import { DebugErrorOverlay, TouchBlockOverlay } from './StreamPlayerOverlays';
import { PIP_ENABLED } from './util/pipFeature';

interface StreamPlayerOverlayStackProps {
  clip: string | undefined;
  controlsOpacity: ComponentProps<typeof ControlsOverlay>['opacity'];
  controlsVisible: boolean;
  lastHttpError: { statusCode: number; url: string } | null;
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
  onTapAreaLayout: ComponentProps<typeof TouchBlockOverlay>['onLayout'];
  paused: boolean;
  pipActive: boolean;
  showNativeControls: boolean;
  /**
   * The overlay is expected but not mounted yet (loading, failed embed or a
   * content gate), so the back button stands on its own.
   */
  showStandaloneBackButton: boolean;
  sleepTimerActive: ComponentProps<typeof ControlsOverlay>['sleepTimerActive'];
  streamInfo: ComponentProps<typeof ControlsOverlay>['streamInfo'];
  togglePictureInPicture: () => void;
  videoTapGesture: ComponentProps<typeof TouchBlockOverlay>['gesture'];
  vod: ComponentProps<typeof ControlsOverlay>['vod'];
}

export function StreamPlayerOverlayStack({
  clip,
  controlsOpacity,
  controlsVisible,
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
  onTapAreaLayout,
  paused,
  pipActive,
  showNativeControls,
  showStandaloneBackButton,
  sleepTimerActive,
  streamInfo,
  togglePictureInPicture,
  videoTapGesture,
  vod,
}: StreamPlayerOverlayStackProps) {
  return (
    <>
      {showNativeControls && (
        <TouchBlockOverlay
          gesture={videoTapGesture}
          onLayout={onTapAreaLayout}
        />
      )}

      {showStandaloneBackButton && onBackPress && (
        <StandaloneOverlayBackButton onPress={onBackPress} />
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
            isVisible: controlsVisible,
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
            vod,
          }}
        />
      )}
    </>
  );
}
