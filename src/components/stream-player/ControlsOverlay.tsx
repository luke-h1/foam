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
import { GlassButtonSurface } from '@app/components/glass-button-surface/GlassButtonSurface';
import { LiveBadge } from '@app/components/live-badge/LiveBadge';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { useVideoLatencySeconds } from '@app/store/stream/react/selectors';
import { theme } from '@app/styles/themes';
import { formatViewCount } from '@app/utils/string/formatViewCount';

import {
  VOD_SKIP_SECONDS,
  VOD_SKIP_SYMBOLS,
  type VodPlaybackRate,
  type VodSkipDirection,
} from './constants';
import { useOverlayLayout } from './hooks/use-overlay-layout';
import { OverlayBackButton } from './OverlayBackButton';
import type { StreamInfo } from './types';
import { formatDuration } from './util/formatStreamDuration';
import {
  buildOverlaySecondaryActions,
  type OverlaySecondaryActionsOptions,
} from './util/overlaySecondaryActions';
import { VodScrubber, type VodScrubberProps } from './VodScrubber';

export interface VodControls extends VodScrubberProps {
  onPlaybackRateChange: (rate: VodPlaybackRate) => void;
  playbackRate: VodPlaybackRate;
}

interface ControlsOverlayProps extends Omit<
  OverlaySecondaryActionsOptions,
  'delaySeconds' | 'onPlaybackRateChange' | 'playbackRate'
> {
  isLandscape: boolean;
  isVisible: boolean;
  isVod: boolean;
  muted?: boolean;
  opacity: SharedValue<number>;
  onBackPress?: () => void;
  onMutePress?: () => void;
  onPlayPausePress: () => void;
  paused: boolean;
  streamInfo?: StreamInfo;
  vodControls?: VodControls;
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
              tintColor={theme.color.text}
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
                name='ellipsis'
                size={18}
                tintColor={theme.color.text}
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
            tintColor={theme.color.text}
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
          name={VOD_SKIP_SYMBOLS[direction]}
          size={22}
          tintColor={theme.color.text}
        />
      </Button>
    </GlassButtonSurface>
  );
}

interface OverlayHeaderProps {
  edgePaddingStyle: StyleProp<ViewStyle>;
  isPortrait: boolean;
  onBackPress?: () => void;
  paddingTop: number;
  showStreamer: boolean;
  streamInfo?: StreamInfo;
}

function OverlayHeader({
  edgePaddingStyle,
  isPortrait,
  onBackPress,
  paddingTop,
  showStreamer,
  streamInfo,
}: OverlayHeaderProps) {
  return (
    <View
      pointerEvents='box-none'
      style={[
        styles.header,
        isPortrait && styles.headerPortrait,
        edgePaddingStyle,
        { paddingTop },
      ]}
    >
      {onBackPress && <OverlayBackButton onPress={onBackPress} />}

      {showStreamer ? (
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
      ) : null}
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
  const size = isPortrait ? 60 : 72;

  return (
    <View pointerEvents='box-none' style={styles.centerControls}>
      {onSkip ? (
        <SkipButton direction='back' onPress={() => onSkip('back')} />
      ) : null}

      <GlassButtonSurface size={size}>
        <Button
          label={paused ? 'Play' : 'Pause'}
          style={[styles.playPauseButton, { height: size, width: size }]}
          onPress={onPlayPausePress}
        >
          <SymbolView
            name={paused ? 'play.fill' : 'pause.fill'}
            size={size / 2}
            tintColor={theme.color.text}
          />
        </Button>
      </GlassButtonSurface>

      {onSkip ? (
        <SkipButton direction='forward' onPress={() => onSkip('forward')} />
      ) : null}
    </View>
  );
}

export function ControlsOverlay({
  isLandscape,
  isVisible,
  isVod,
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
  vodControls,
}: ControlsOverlayProps) {
  const { bottomOffset, headerTopOffset, edgePaddingStyle, isPortrait } =
    useOverlayLayout(isLandscape);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    pointerEvents: opacity.get() > 0.01 ? 'box-none' : 'none',
  }));

  const latencySeconds = useVideoLatencySeconds();

  const secondaryMenu = buildOverlaySecondaryActions({
    delaySeconds: isVod ? null : latencySeconds,
    onCreateClipPress,
    onPipPress,
    onPlaybackRateChange: vodControls?.onPlaybackRateChange,
    onRefresh,
    onSharePress,
    onSleepTimerPress,
    pipActive,
    playbackRate: vodControls?.playbackRate,
    sleepTimerActive,
  });

  const handleSecondaryAction = ({ nativeEvent }: NativeActionEvent) => {
    secondaryMenu.select(nativeEvent.event);
  };

  return (
    <Animated.View style={[styles.controlsOverlay, animatedStyle]}>
      <LinearGradient
        colors={['rgba(0,0,0,0.86)', 'rgba(0,0,0,0.42)', 'transparent']}
        style={styles.topGradient}
        pointerEvents='none'
      />

      <OverlayHeader
        edgePaddingStyle={edgePaddingStyle}
        isPortrait={isPortrait}
        onBackPress={onBackPress}
        paddingTop={headerTopOffset}
        showStreamer={isVod || !isPortrait}
        streamInfo={streamInfo}
      />

      <CenterControls
        isPortrait={isPortrait}
        onPlayPausePress={onPlayPausePress}
        onSkip={vodControls?.onSkip}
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
          edgePaddingStyle,
          { paddingBottom: bottomOffset },
        ]}
      >
        {vodControls && !isPortrait ? <VodScrubber {...vodControls} /> : null}

        <View
          pointerEvents='box-none'
          style={[
            styles.bottomControls,
            isPortrait && styles.bottomControlsPortrait,
          ]}
        >
          {isVod ? null : (
            <StreamMetadataColumn
              isPortrait={isPortrait}
              isVisible={isVisible}
              streamInfo={streamInfo}
            />
          )}

          {vodControls && isPortrait ? (
            <View style={styles.spacer}>
              <VodScrubber {...vodControls} />
            </View>
          ) : (
            <View style={styles.spacer} />
          )}
          <PlayerActionButtons
            handleSecondaryAction={handleSecondaryAction}
            muted={muted}
            onMutePress={onMutePress}
            secondaryActions={secondaryMenu.actions}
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
    paddingTop: theme.space48,
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },
  bottomAreaPortrait: {
    bottom: theme.space8,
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
    gap: theme.space16,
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
    color: theme.color.text,
    ...sizeStyles.caption,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    opacity: 0.88,
  },
  durationTextPortrait: {
    ...sizeStyles.caption,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: theme.space12,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1,
  },
  headerPortrait: {
    alignItems: 'center',
  },
  liveRail: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space8,
    minWidth: 0,
  },
  liveRailPortrait: {
    backgroundColor: theme.color.scrim,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    paddingHorizontal: theme.space8,
    paddingVertical: theme.space4,
  },
  playPauseButton: {
    alignItems: 'center',
    justifyContent: 'center',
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
    color: theme.color.text,
    flex: 1,
    ...sizeStyles.body,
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
    marginLeft: theme.space48,
  },
  headerMetadataPortrait: {
    flex: 0,
    maxWidth: '52%',
  },
  streamTitleTop: {
    color: theme.color.text,
    ...sizeStyles.caption,
    fontWeight: '500',
    opacity: 0.74,
  },
  categoryText: {
    color: theme.color.text,
    ...sizeStyles.caption,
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
    color: theme.color.text,
    ...sizeStyles.caption,
    fontWeight: '600',
    opacity: 0.88,
  },
});
