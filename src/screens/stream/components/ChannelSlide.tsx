import { StyleSheet } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { Image } from '@app/components/image/Image';
import { MEDIA_THUMBNAIL_SIZE } from '@app/components/live-stream-card/util/thumbnailSizes';
import { theme } from '@app/styles/themes';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';

import type { LiveChannel } from '../types';
import { ChannelLabel } from './ChannelLabel';

interface ChannelSlideProps {
  channel: LiveChannel;
  index: number;
  position: SharedValue<number>;
  width: number;
}

/**
 * The still that stands in for a channel while a swipe brings it on screen.
 */
export function ChannelSlide({
  channel,
  index,
  position,
  width,
}: ChannelSlideProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (index - position.get()) * width }],
  }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
      pointerEvents='none'
      style={[styles.slide, animatedStyle]}
    >
      {channel.stream ? (
        <Image
          contentFit='cover'
          source={getTwitchThumbnailUrl(
            channel.stream.thumbnail_url,
            MEDIA_THUMBNAIL_SIZE,
          )}
          containerStyle={StyleSheet.absoluteFill}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <ChannelLabel channel={channel} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slide: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.color.background,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
});
