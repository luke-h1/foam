import { useEffect, useState } from 'react';
import {
  type StyleProp,
  StyleSheet,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

import {
  type MenuAction,
  MenuView,
  type NativeActionEvent,
} from '@expo/ui/community/menu';
import { LinearGradient } from 'expo-linear-gradient';

import { Button } from '@app/components/button/Button';
import { LiveBadge } from '@app/components/live-badge/LiveBadge';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';
import { formatViewCount } from '@app/utils/string/formatViewCount';

import {
  VOD_SKIP_SECONDS,
  type VodPlaybackRate,
  type VodSkipDirection,
} from './constants';
import { GlassButtonSurface } from './GlassButtonSurface';
import { useOverlayLayout } from './hooks/use-overlay-layout';
import { useOverlaySecondaryActions } from './hooks/use-overlay-secondary-actions';
import { OverlayBackButton } from './OverlayBackButton';
import type { StreamInfo } from './types';
import { formatDuration } from './util/formatStreamDuration';
import { VodScrubber, type VodScrubberProps } from './VodScrubber';

export interface VodControls extends VodScrubberProps {
  onPlaybackRateChange: (rate: VodPlaybackRate) => void;
  playbackRate: VodPlaybackRate;
}

interface ControlsOverlayProps {
  isLandscape?: boolean;
  isVisible: boolean;
  muted?: boolean;
  opacity: SharedValue<number>;
  onBackPress?: () => void;
  onCreateClipPress?: () => void;
  onMutePress?: () => void;
  onPipPress?: () => void;
  onPlayPausePress: () => void;
  onRefresh?: () => void;
  onSharePress?: () => void;
  onSleepTimerPress?: () => void;
  paused: boolean;
  pipActive?: boolean;
  sleepTimerActive?: boolean;
  streamInfo?: StreamInfo;
  vod?: VodControls;
}

function StreamDurationLabel({
  isVisible,
  startedAt,
  style,
}: {
  isVisible: boolean;
  startedAt?: string;
  style?: StyleProp<TextStyle>;
}) {
  const [duration, setDuration] = useState('0:00');

  useEffect(() => {
    if (!isVisible || !startedAt) {
      return;
    }

    const updateDuration = () => {
      setDuration(formatDuration(startedAt));
    };

    updateDuration();

    const interval = setInterval(updateDuration, 1000);
    return () => clearInterval(interval);
  }, [isVisible, startedAt]);

  return <Text style={style}>{startedAt ? duration : '0:00'}</Text>;
}

interface PlayerActionButtonsProps {
  handleSecondaryAction: (event: NativeActionEvent) => void;
  muted: boolean | undefined;
  onMutePress: ControlsOverlayProps['onMutePress'];
  secondaryActions: MenuAction[];
}

function PlayerActionButtons({
  handleSecondaryAction,
  muted,
  onMutePress,
  secondaryActions,
}: PlayerActionButtonsProps) {
  return (
    <>
      {onMutePress && (
        <GlassButtonSurface>
          <Button
            label={muted ? 'Unmute' : 'Mute'}
            style={styles.controlButton}
            onPress={onMutePress}
          >
            <SymbolView
              name={muted ? 'speaker.slash.fill' : 'speaker.wave.2.fill'}
              size={18}
              tintColor={theme.colorWhite}
            />
          </Button>
        </GlassButtonSurface>
      )}

      {secondaryActions.length > 0 && (
        <MenuView
          actions={secondaryActions}
          onPressAction={handleSecondaryAction}
        >
          <GlassButtonSurface>
            <View
              accessibilityLabel='More'
              accessibilityRole='button'
              style={styles.controlButton}
            >
              <SymbolView
                name='ellipsis.circle'
                size={18}
                tintColor={theme.colorWhite}
              />
            </View>
          </GlassButtonSurface>
        </MenuView>
      )}
    </>
  );
}

function StreamMetadataColumn({
  isPortrait,
  isVisible,
  streamInfo,
}: {
  isPortrait: boolean;
  isVisible: boolean;
  streamInfo: ControlsOverlayProps['streamInfo'];
}) {
  return (
    <View pointerEvents='box-none' style={styles.streamMetadataColumn}>
      <View style={[styles.liveRail, isPortrait && styles.liveRailPortrait]}>
        <LiveBadge label='LIVE' />
        <StreamDurationLabel
          style={[
            styles.durationText,
            isPortrait && styles.durationTextPortrait,
          ]}
          {...{ isVisible, startedAt: streamInfo?.startedAt }}
        />
        <View
          style={[
            styles.viewerCountRow,
            isPortrait && styles.viewerCountRowPortrait,
          ]}
        >
          <SymbolView
            name='person'
            size={13}
            style={styles.userIcon}
            tintColor={theme.colorWhite}
          />
          <Text style={styles.viewerCountText}>
            {formatViewCount(streamInfo?.viewerCount)}
          </Text>
        </View>
      </View>
      {streamInfo?.gameName && !isPortrait && (
        <Text numberOfLines={1} style={styles.categoryText}>
          {streamInfo.gameName}
        </Text>
      )}
    </View>
  );
}

function SkipButton({
  direction,
  onPress,
}: {
  direction: VodSkipDirection;
  onPress: () => void;
}) {
  const isBack = direction === 'back';

  return (
    <GlassButtonSurface>
      <Button
        label={`${isBack ? 'Back' : 'Forward'} ${VOD_SKIP_SECONDS} seconds`}
        style={styles.controlButton}
        onPress={onPress}
      >
        <SymbolView
          name={
            isBack
              ? (`gobackward.${VOD_SKIP_SECONDS}` as const)
              : (`goforward.${VOD_SKIP_SECONDS}` as const)
          }
          size={22}
          tintColor={theme.colorWhite}
        />
      </Button>
    </GlassButtonSurface>
  );
}

interface OverlayHeaderProps {
  horizontalInsetStyle: StyleProp<ViewStyle>;
  isPortrait: boolean;
  onBackPress?: () => void;
  paddingTop: number;
  streamInfo?: StreamInfo;
}

function OverlayHeader({
  horizontalInsetStyle,
  isPortrait,
  onBackPress,
  paddingTop,
  streamInfo,
}: OverlayHeaderProps) {
  return (
    <View
      pointerEvents='box-none'
      style={[
        styles.header,
        isPortrait && styles.headerPortrait,
        horizontalInsetStyle,
        { paddingTop },
      ]}
    >
      {onBackPress && <OverlayBackButton onPress={onBackPress} />}

      <View
        pointerEvents='none'
        style={[
          styles.headerMetadata,
          isPortrait && styles.headerMetadataPortrait,
          !onBackPress && styles.headerMetadataBesideFallbackBack,
        ]}
      >
        <Text numberOfLines={1} style={styles.streamerNameTop}>
          {streamInfo?.userName || streamInfo?.userLogin || ''}
        </Text>
        {streamInfo?.title && !isPortrait && (
          <Text numberOfLines={1} style={styles.streamTitleTop}>
            {streamInfo.title}
          </Text>
        )}
      </View>
    </View>
  );
}

interface CenterControlsProps {
  isPortrait: boolean;
  onPlayPausePress: () => void;
  onSkip?: (direction: VodSkipDirection) => void;
  paused: boolean;
}

function CenterControls({
  isPortrait,
  onPlayPausePress,
  onSkip,
  paused,
}: CenterControlsProps) {
  return (
    <View pointerEvents='box-none' style={styles.centerControls}>
      {onSkip ? (
        <SkipButton direction='back' onPress={() => onSkip('back')} />
      ) : null}

      <Button
        label={paused ? 'Play' : 'Pause'}
        style={[
          styles.playPauseButton,
          isPortrait && styles.playPauseButtonPortrait,
        ]}
        onPress={onPlayPausePress}
      >
        <SymbolView
          name={paused ? 'play.fill' : 'pause.fill'}
          size={44}
          tintColor={theme.colorWhite}
        />
      </Button>

      {onSkip ? (
        <SkipButton direction='forward' onPress={() => onSkip('forward')} />
      ) : null}
    </View>
  );
}

export function ControlsOverlay({
  isLandscape,
  isVisible,
  muted,
  opacity,
  onBackPress,
  onCreateClipPress,
  onMutePress,
  onPipPress,
  onPlayPausePress,
  onRefresh,
  onSharePress,
  onSleepTimerPress,
  paused,
  pipActive,
  sleepTimerActive,
  streamInfo,
  vod,
}: ControlsOverlayProps) {
  const { bottomOffset, headerTopOffset, horizontalInsetStyle, isPortrait } =
    useOverlayLayout(isLandscape);

  const scrubberBesideActions = isPortrait;

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    pointerEvents: opacity.get() > 0.01 ? 'box-none' : 'none',
  }));

  const { actions: secondaryActions, handleAction: handleSecondaryAction } =
    useOverlaySecondaryActions({
      onCreateClipPress,
      onPipPress,
      onPlaybackRateChange: vod?.onPlaybackRateChange,
      onRefresh,
      onSharePress,
      onSleepTimerPress,
      pipActive,
      playbackRate: vod?.playbackRate,
      sleepTimerActive,
    });

  return (
    <Animated.View style={[styles.controlsOverlay, animatedStyle]}>
      <LinearGradient
        colors={['rgba(0,0,0,0.86)', 'rgba(0,0,0,0.42)', 'transparent']}
        style={styles.topGradient}
        pointerEvents='none'
      />

      <OverlayHeader
        horizontalInsetStyle={horizontalInsetStyle}
        isPortrait={isPortrait}
        onBackPress={onBackPress}
        paddingTop={headerTopOffset}
        streamInfo={streamInfo}
      />

      <CenterControls
        isPortrait={isPortrait}
        onPlayPausePress={onPlayPausePress}
        onSkip={vod?.onSkip}
        paused={paused}
      />

      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.48)', 'rgba(0,0,0,0.92)']}
        style={styles.bottomGradient}
        pointerEvents='none'
      />

      <View
        pointerEvents='box-none'
        style={[
          styles.bottomArea,
          isPortrait && styles.bottomAreaPortrait,
          horizontalInsetStyle,
          { paddingBottom: bottomOffset },
        ]}
      >
        {vod && !scrubberBesideActions ? <VodScrubber {...vod} /> : null}

        <View
          pointerEvents='box-none'
          style={[
            styles.bottomControls,
            isPortrait && styles.bottomControlsPortrait,
          ]}
        >
          {vod ? null : (
            <StreamMetadataColumn
              isPortrait={isPortrait}
              isVisible={isVisible}
              streamInfo={streamInfo}
            />
          )}

          {vod && scrubberBesideActions ? (
            <View style={styles.spacer}>
              <VodScrubber {...vod} />
            </View>
          ) : (
            <View style={styles.spacer} />
          )}
          <PlayerActionButtons
            handleSecondaryAction={handleSecondaryAction}
            muted={muted}
            onMutePress={onMutePress}
            secondaryActions={secondaryActions}
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bottomArea: {
    bottom: 0,
    gap: theme.space8,
    left: 0,
    paddingHorizontal: theme.space20,
    paddingTop: theme.space44,
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },
  bottomAreaPortrait: {
    bottom: theme.space8,
    paddingHorizontal: theme.space12,
    paddingTop: 0,
  },
  bottomControls: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: theme.space8,
  },
  bottomControlsPortrait: {
    alignItems: 'center',
  },
  bottomGradient: {
    bottom: 0,
    height: 156,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  centerControls: {
    alignItems: 'center',
    bottom: 0,
    flexDirection: 'row',
    gap: theme.space20,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  controlButton: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  controlsOverlay: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  durationText: {
    color: theme.colorWhite,
    fontSize: theme.fontSize12,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    opacity: 0.88,
  },
  durationTextPortrait: {
    fontSize: theme.fontSize11,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: theme.space12,
    left: 0,
    paddingHorizontal: theme.space20,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1,
  },
  headerPortrait: {
    alignItems: 'center',
    paddingHorizontal: theme.space12,
  },
  liveRail: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space8,
    minWidth: 0,
  },
  liveRailPortrait: {
    backgroundColor: theme.color.scrim.dark,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    paddingHorizontal: theme.space8,
    paddingVertical: theme.space4,
  },
  playPauseButton: {
    alignItems: 'center',
    backgroundColor: theme.color.scrim.dark,
    borderRadius: theme.radius.full,
    boxShadow: theme.elevation.floating,
    height: 96,
    justifyContent: 'center',
    width: 96,
  },
  playPauseButtonPortrait: {
    height: 68,
    width: 68,
  },
  spacer: {
    flex: 1,
  },
  streamMetadataColumn: {
    alignItems: 'flex-start',
    flex: 1,
    gap: theme.space8,
    minWidth: 0,
  },
  streamerNameTop: {
    color: theme.colorWhite,
    flex: 1,
    fontSize: theme.fontSize16,
    fontWeight: '800',
    opacity: 0.95,
  },
  headerMetadata: {
    flex: 1,
    gap: 2,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 0,
  },
  headerMetadataBesideFallbackBack: {
    marginLeft: theme.space44,
  },
  headerMetadataPortrait: {
    flex: 0,
    maxWidth: '52%',
  },
  streamTitleTop: {
    color: theme.colorWhite,
    fontSize: theme.fontSize12,
    fontWeight: '500',
    opacity: 0.74,
  },
  categoryText: {
    color: theme.colorWhite,
    fontSize: theme.fontSize12,
    fontWeight: '600',
    maxWidth: '85%',
    opacity: 0.72,
  },
  topGradient: {
    height: 132,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  userIcon: {
    opacity: 0.86,
  },
  viewerCountRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space8,
  },
  viewerCountRowPortrait: {
    display: 'none',
  },
  viewerCountText: {
    color: theme.colorWhite,
    fontSize: theme.fontSize12,
    fontWeight: '600',
    opacity: 0.88,
  },
});
