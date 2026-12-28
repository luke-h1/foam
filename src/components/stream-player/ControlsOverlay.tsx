import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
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
import { BACK_SYMBOL_NAME } from '@app/components/ui/icon/constants';
import { Text } from '@app/components/ui/text/Text';
import { useVideoLatencySeconds } from '@app/store/stream/react/selectors';
import { theme } from '@app/styles/themes';

import {
  VOD_SKIP_SECONDS,
  VOD_SKIP_SYMBOLS,
  type VodPlaybackRate,
  type VodSkipDirection,
} from './constants';
import { useOverlayLayout } from './hooks/use-overlay-layout';
import type { StreamInfo } from './types';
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
  coveredRight: number;
  isLandscape: boolean;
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
  children: ReactNode;
  onBackPress?: () => void;
  paddingTop: number;
}

function OverlayHeader({
  edgePaddingStyle,
  isPortrait,
  children,
  onBackPress,
  paddingTop,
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

      {children}
    </View>
  );
}

interface VodHeadingProps {
  isPortrait: boolean;
  onBackPress?: () => void;
  streamInfo?: StreamInfo;
}

function VodHeading({ isPortrait, onBackPress, streamInfo }: VodHeadingProps) {
  return (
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
  coveredRight,
  isLandscape,
  isVod,
  muted,
  opacity,
  onBackPress,
  onCreateClipPress,
  onMutePress,
  onPipPress,
  onPlayPausePress,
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
    onSharePress,
    onSleepTimerPress,
    pipActive,
    playbackRate: vodControls?.playbackRate,
    sleepTimerActive,
  });

  const handleSecondaryAction = ({ nativeEvent }: NativeActionEvent) => {
    secondaryMenu.select(nativeEvent.event);
  };

  const actionButtons = (
    <PlayerActionButtons
      handleSecondaryAction={handleSecondaryAction}
      muted={muted}
      onMutePress={onMutePress}
      secondaryActions={secondaryMenu.actions}
    />
  );

  return (
    <Animated.View style={[styles.controlsOverlay, animatedStyle]}>
      <LinearGradient
        // oxlint-disable-next-line local/no-hardcoded-color -- keeps the controls readable over any video frame
        colors={['rgba(0,0,0,0.86)', 'rgba(0,0,0,0.42)', 'transparent']}
        style={styles.topGradient}
        pointerEvents='none'
      />

      <View
        pointerEvents='box-none'
        style={[StyleSheet.absoluteFill, { right: coveredRight }]}
      >
        <OverlayHeader
          edgePaddingStyle={edgePaddingStyle}
          isPortrait={isPortrait}
          onBackPress={onBackPress}
          paddingTop={headerTopOffset}
        >
          {isVod ? (
            <VodHeading
              isPortrait={isPortrait}
              onBackPress={onBackPress}
              streamInfo={streamInfo}
            />
          ) : (
            <>
              <View style={styles.spacer} />
              {actionButtons}
            </>
          )}
        </OverlayHeader>

        <CenterControls
          isPortrait={isPortrait}
          onPlayPausePress={onPlayPausePress}
          onSkip={vodControls?.onSkip}
          paused={paused}
        />
      </View>

      <LinearGradient
        // oxlint-disable-next-line local/no-hardcoded-color -- keeps the controls readable over any video frame
        colors={['transparent', 'rgba(0,0,0,0.48)', 'rgba(0,0,0,0.92)']}
        style={styles.bottomGradient}
        pointerEvents='none'
      />

      {isVod ? (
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
            {vodControls && isPortrait ? (
              <View style={styles.spacer}>
                <VodScrubber {...vodControls} />
              </View>
            ) : (
              <View style={styles.spacer} />
            )}
            {actionButtons}
          </View>
        </View>
      ) : null}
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
  spacer: {
    flex: 1,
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
});
