import { useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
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

import { GlassButton } from '@app/components/glass-button/GlassButton';
import { LiveBadge } from '@app/components/live-badge/LiveBadge';
import { BACK_SYMBOL_NAME } from '@app/components/ui/icon/constants';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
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
}: {
  isVisible: boolean;
  startedAt?: string;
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

  return (
    <Text type='caption' weight='semibold' tabular>
      {startedAt ? duration : '0:00'}
    </Text>
  );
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
        <GlassButton
          icon={muted ? 'speaker.slash.fill' : 'speaker.wave.2.fill'}
          label={muted ? 'Unmute' : 'Mute'}
          onPress={onMutePress}
        />
      )}

      {secondaryActions.length > 0 && (
        <MenuView
          actions={secondaryActions}
          onPressAction={handleSecondaryAction}
        >
          <GlassButton icon='ellipsis' label='More' />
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
        <LiveBadge />
        <StreamDurationLabel
          {...{ isVisible, startedAt: streamInfo?.startedAt }}
        />
        {isPortrait ? null : (
          <View style={styles.viewerCountRow}>
            <SymbolView name='person' size={13} tintColor={theme.color.text} />
            <Text type='caption' weight='semibold' tabular>
              {formatViewCount(streamInfo?.viewerCount)}
            </Text>
          </View>
        )}
      </View>
      {streamInfo?.gameName && !isPortrait && (
        <Text type='caption' numberOfLines={1}>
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
  return (
    <GlassButton
      icon={VOD_SKIP_SYMBOLS[direction]}
      iconSize={22}
      label={`${direction === 'back' ? 'Back' : 'Forward'} ${VOD_SKIP_SECONDS} seconds`}
      onPress={onPress}
    />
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
      {onBackPress && (
        <GlassButton
          icon={BACK_SYMBOL_NAME}
          label='Back'
          onPress={onBackPress}
        />
      )}

      {showStreamer ? (
        <View
          pointerEvents='none'
          style={[
            styles.headerMetadata,
            !onBackPress && styles.headerMetadataBesideFallbackBack,
          ]}
        >
          <Text type='headline' numberOfLines={1}>
            {streamInfo?.userName || streamInfo?.userLogin || ''}
          </Text>
          {streamInfo?.title && !isPortrait && (
            <Text type='caption' numberOfLines={1}>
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

      <GlassButton
        icon={paused ? 'play.fill' : 'pause.fill'}
        iconSize={size / 2}
        label={paused ? 'Play' : 'Pause'}
        onPress={onPlayPausePress}
        size={size}
      />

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
        // oxlint-disable-next-line local/no-hardcoded-color -- keeps the controls readable over any video frame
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
        // oxlint-disable-next-line local/no-hardcoded-color -- keeps the controls readable over any video frame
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
  controlsOverlay: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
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
  spacer: {
    flex: 1,
  },
  streamMetadataColumn: {
    alignItems: 'flex-start',
    flex: 1,
    gap: theme.space8,
    minWidth: 0,
  },
  headerMetadata: {
    flex: 1,
    justifyContent: 'center',
    minHeight: theme.touchTarget,
    minWidth: 0,
  },
  headerMetadataBesideFallbackBack: {
    marginLeft: theme.space48,
  },
  topGradient: {
    height: 132,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  viewerCountRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space8,
  },
});
