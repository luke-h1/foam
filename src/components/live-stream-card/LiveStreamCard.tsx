import { memo, useCallback } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useQueryClient } from '@tanstack/react-query';
import { Link, router } from 'expo-router';

import { LiveBadge } from '@app/components/live-badge/LiveBadge';
import { Text } from '@app/components/ui/text/Text';
import { impact } from '@app/lib/haptics';
import { twitchKeys } from '@app/lib/react-query/queryKeys';
import { showActionMenu } from '@app/store/overlays/show-action-menu';
import type { StreamListLayout } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import type { TwitchStream } from '@app/types/twitch/stream';
import { elapsedStreamTime } from '@app/utils/date-time/elapsedStreamTime';
import { shareDeepLink } from '@app/utils/sharing/shareDeepLink';
import {
  formatViewCount,
  formatViewCountCompact,
} from '@app/utils/string/formatViewCount';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';

import { Avatar } from '../avatar/Avatar';
import { Button } from '../button/Button';
import { Image } from '../image/Image';
import { PressableArea } from '../pressable-area/PressableArea';
import {
  COMPACT_THUMBNAIL_SIZE,
  COMPACT_THUMBNAIL_WIDTH,
  MEDIA_THUMBNAIL_SIZE,
} from './util/thumbnailSizes';

interface Props {
  stream: TwitchStream;
  /**
   * The list this card is in: `top` or a category id. The live screen uses it to
   * fill its channel tabs.
   */
  from?: string;
  layout?: StreamListLayout;
  showCategory?: boolean;
}

const LANGUAGE_NAMES = new Map([
  ['en', 'English'],
  ['es', 'Spanish'],
  ['ja', 'Japanese'],
  ['ko', 'Korean'],
  ['fr', 'French'],
  ['de', 'German'],
  ['pt', 'Portuguese'],
  ['ru', 'Russian'],
  ['it', 'Italian'],
  ['pl', 'Polish'],
  ['tr', 'Turkish'],
  ['zh', 'Chinese'],
  ['zh-hk', 'Cantonese'],
  ['uk', 'Ukrainian'],
  ['ar', 'Arabic'],
  ['cs', 'Czech'],
  ['nl', 'Dutch'],
  ['th', 'Thai'],
  ['vi', 'Vietnamese'],
  ['id', 'Indonesian'],
  ['tl', 'Tagalog'],
  ['hi', 'Hindi'],
  ['hu', 'Hungarian'],
  ['sv', 'Swedish'],
  ['fi', 'Finnish'],
  ['da', 'Danish'],
  ['no', 'Norwegian'],
  ['el', 'Greek'],
  ['ro', 'Romanian'],
  ['bg', 'Bulgarian'],
  ['sk', 'Slovak'],
  ['ca', 'Catalan'],
  ['ms', 'Malay'],
]);

const LANGUAGE_TAGS = new Set(
  Array.from(LANGUAGE_NAMES.values(), language => language.toLowerCase()),
);

function LiveStreamCardComponent({
  stream,
  from,
  layout = 'compact',
  showCategory = true,
}: Props) {
  const queryClient = useQueryClient();

  const liveStreamHref = {
    pathname: '/streams/live-stream/[id]',
    params: from ? { id: stream.user_login, from } : { id: stream.user_login },
  } as const;

  const thumbnailSize =
    layout === 'media' ? MEDIA_THUMBNAIL_SIZE : COMPACT_THUMBNAIL_SIZE;

  const thumbnailUrl = getTwitchThumbnailUrl(
    stream.thumbnail_url,
    thumbnailSize,
  );

  const profilePicture = stream.profilePicture;

  const handleStreamPressIn = () => router.prefetch(liveStreamHref);

  const handleStreamPress = useCallback(() => {
    queryClient.setQueryData(twitchKeys.stream(stream.user_login), stream);
  }, [queryClient, stream]);

  const handleStreamerPressIn = useCallback(() => {
    router.prefetch({
      pathname: '/streams/streamer-profile/[id]',
      params: { id: stream.user_login },
    });
  }, [stream.user_login]);

  const handleStreamerPress = useCallback(() => {
    router.navigate({
      pathname: '/streams/streamer-profile/[id]',
      params: { id: stream.user_login },
    });
  }, [stream.user_login]);

  const handleCategoryPress = useCallback(() => {
    router.navigate({
      pathname: '/category/[id]',
      params: { id: stream.game_id },
    });
  }, [stream.game_id]);

  const handleShare = useCallback(() => {
    void shareDeepLink({
      kind: 'liveStream',
      login: stream.user_login,
      displayName: stream.user_name,
    });
  }, [stream.user_login, stream.user_name]);

  const handleLongPress = useCallback(() => {
    impact('medium');

    showActionMenu({
      title: stream.user_name,
      actions: [
        { label: 'View profile', onPress: handleStreamerPress },
        { label: 'Share channel', onPress: handleShare },
      ],
    });
  }, [handleShare, handleStreamerPress, stream.user_name]);

  const cardAccessibilityLabel = `${stream.user_name}, live, ${
    stream.game_name
  }, ${formatViewCount(stream.viewer_count)} watching, ${stream.title}`;

  const viewerLabel = formatViewCountCompact(stream.viewer_count);

  const uptime = elapsedStreamTime(stream.started_at);

  const languageLabel =
    LANGUAGE_NAMES.get(stream.language) ??
    stream.tags?.find(tag => LANGUAGE_TAGS.has(tag.toLowerCase()));

  const context = showCategory ? stream.game_name : languageLabel;
  const metaLabel = context ? `${context} · ${uptime}` : uptime;

  const meta = (
    <Text type='footnote' color='textSecondary' tabular numberOfLines={1}>
      {metaLabel}
    </Text>
  );

  const metaLine = showCategory ? (
    <PressableArea
      accessibilityLabel={`${stream.game_name} category`}
      onPress={handleCategoryPress}
      hitSlop={theme.space8}
      style={styles.inlineButton}
    >
      {meta}
    </PressableArea>
  ) : (
    meta
  );

  const pressProps = {
    onPress: handleStreamPress,
    onPressIn: handleStreamPressIn,
    onLongPress: Platform.OS === 'ios' ? undefined : handleLongPress,
    accessibilityLabel: cardAccessibilityLabel,
  };

  const card =
    layout === 'media' ? (
      <Button {...pressProps} style={styles.mediaCard}>
        <Link.AppleZoom>
          <View collapsable={false}>
            <Image
              source={thumbnailUrl}
              style={styles.mediaImage}
              containerStyle={styles.mediaImage}
              transition={150}
            />
            <LiveBadge label={viewerLabel} style={styles.mediaBadge} />
          </View>
        </Link.AppleZoom>

        <View style={styles.mediaDetailsRow}>
          <PressableArea
            accessibilityLabel={`${stream.user_name}'s profile`}
            onPress={handleStreamerPress}
            onPressIn={handleStreamerPressIn}
            hitSlop={theme.space8}
          >
            <Avatar uri={profilePicture} name={stream.user_name} size={36} />
          </PressableArea>

          <View style={styles.details}>
            <Text type='body' weight='semibold' numberOfLines={1}>
              {stream.user_name}
            </Text>
            <Text type='subhead' color='textSecondary' numberOfLines={1}>
              {stream.title}
            </Text>
            {metaLine}
          </View>
        </View>
      </Button>
    ) : (
      <PressableArea {...pressProps} feedback='highlight'>
        <View style={styles.row}>
          <View>
            <Image
              source={thumbnailUrl}
              style={styles.thumbnail}
              containerStyle={styles.thumbnail}
              transition={150}
            />
            <LiveBadge label={viewerLabel} style={styles.thumbnailBadge} />
          </View>

          <View style={styles.details}>
            <PressableArea
              accessibilityLabel={`${stream.user_name}'s profile`}
              onPress={handleStreamerPress}
              onPressIn={handleStreamerPressIn}
              hitSlop={theme.space8}
              style={styles.inlineButton}
            >
              <Text type='body' weight='semibold' numberOfLines={1}>
                {stream.user_name}
              </Text>
            </PressableArea>

            <Text type='subhead' color='textSecondary' numberOfLines={2}>
              {stream.title}
            </Text>

            {metaLine}
          </View>
        </View>
      </PressableArea>
    );

  return (
    <Link asChild href={liveStreamHref}>
      <Link.Trigger>{card}</Link.Trigger>
      <Link.Menu>
        <Link.MenuAction
          icon='person.crop.circle'
          onPress={handleStreamerPress}
        >
          {/* oxlint-disable-next-line react-doctor/rn-no-raw-text -- MenuAction reads its title from string children and renders a native UIAction, not a View. */}
          View profile
        </Link.MenuAction>
        <Link.MenuAction icon='square.and.arrow.up' onPress={handleShare}>
          {/* oxlint-disable-next-line react-doctor/rn-no-raw-text -- MenuAction reads its title from string children and renders a native UIAction, not a View. */}
          Share channel
        </Link.MenuAction>
      </Link.Menu>
    </Link>
  );
}

export const LiveStreamCard = memo(LiveStreamCardComponent);

const styles = StyleSheet.create({
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space8,
  },
  thumbnail: {
    aspectRatio: 16 / 9,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    width: COMPACT_THUMBNAIL_WIDTH,
  },
  thumbnailBadge: {
    bottom: theme.space8,
    left: theme.space8,
    position: 'absolute',
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  inlineButton: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  mediaBadge: {
    left: theme.space8,
    position: 'absolute',
    top: theme.space8,
  },
  mediaCard: {
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
  mediaImage: {
    aspectRatio: 16 / 9,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    width: '100%',
  },
  mediaDetailsRow: {
    flexDirection: 'row',
    gap: theme.space12,
    marginTop: theme.space12,
  },
});
