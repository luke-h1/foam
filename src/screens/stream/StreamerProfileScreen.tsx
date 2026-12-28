import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';

import { Button } from '@app/components/button/Button';
import {
  FlashList,
  type FlashListRef,
  type ListRenderItem,
} from '@app/components/flash-list/FlashList';
import { Image } from '@app/components/image/Image';
import { SegmentedControl } from '@app/components/segmented-control/SegmentedControl';
import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Skeleton } from '@app/components/ui/skeleton/Skeleton';
import { Text } from '@app/components/ui/text/Text';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { streamElementsChatStatsQueryOptions } from '@app/lib/react-query/queries/streamelements';
import {
  streamQueryOptions,
  userQueryOptions,
} from '@app/lib/react-query/queries/twitch';
import { theme } from '@app/styles/themes';
import type { TwitchClip } from '@app/types/twitch/clip';
import type { UserInfoResponse } from '@app/types/twitch/user';
import type { TwitchVideo } from '@app/types/twitch/video';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';
import { formatClockDuration } from '@app/utils/date-time/formatClockDuration';
import { shareDeepLink } from '@app/utils/sharing/shareDeepLink';
import { formatViewCount } from '@app/utils/string/formatViewCount';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';
import { isTwitchThumbnailPlaceholder } from '@app/utils/twitch/isTwitchThumbnailPlaceholder';

import { ProfileChatStats } from './components/ProfileChatStats';
import { WatchLiveButton } from './components/WatchLiveButton';
import { useStreamerProfileTab } from './hooks/use-streamer-profile-tab';
import type { ProfileListItem, ProfileTab } from './types';

interface StreamerProfileScreenProps {
  id: string;
}

const WIDE_COLUMN_COUNT = 2;
const ITEMS_ABOVE_CHAT_STATS = WIDE_COLUMN_COUNT * 2;

type ProfileListExtraData = {
  activeTab: ProfileTab;
};

function getClipThumbnailUrl(clip: TwitchClip) {
  return clip.thumbnail_url
    .replace('-preview-480x272', '-preview-640x360')
    .replace('-preview-260x147', '-preview-640x360');
}

function getVodThumbnailUrl(vod: TwitchVideo, fallback: string) {
  if (!vod.thumbnail_url || isTwitchThumbnailPlaceholder(vod.thumbnail_url)) {
    return fallback;
  }

  return getTwitchThumbnailUrl(vod.thumbnail_url, { width: 640, height: 360 });
}

function formatVodDuration(duration: string) {
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(duration);

  if (!match || (!match[1] && !match[2] && !match[3])) {
    return duration;
  }

  const totalSeconds =
    Number(match[1] ?? 0) * 3600 +
    Number(match[2] ?? 0) * 60 +
    Number(match[3] ?? 0);

  return formatClockDuration(totalSeconds);
}

function formatDuration(duration: number) {
  return formatClockDuration(Math.max(0, Math.round(duration)));
}

function formatRelativeAge(value: string) {
  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const diffSeconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));

  const units = [
    { label: 'y', seconds: 31_536_000 },
    { label: 'mo', seconds: 2_592_000 },
    { label: 'd', seconds: 86_400 },
    { label: 'h', seconds: 3600 },
    { label: 'm', seconds: 60 },
  ] as const;

  const unit = units.find(item => diffSeconds >= item.seconds);

  if (!unit) {
    return 'now';
  }

  return `${Math.floor(diffSeconds / unit.seconds)}${unit.label} ago`;
}

interface StreamerProfileHeaderProps {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  user: UserInfoResponse;
}

function StreamerProfileHeader({
  activeTab,
  onTabChange,
  user,
}: StreamerProfileHeaderProps) {
  const hasOwnHandle =
    normaliseChatUsername(user.display_name) !==
    normaliseChatUsername(user.login);

  return (
    <View style={styles.header}>
      <View style={styles.identity}>
        <Image
          source={user.profile_image_url}
          cacheVariant='avatar'
          style={styles.avatar}
          containerStyle={styles.avatar}
          contentFit='cover'
        />
        <Text type='title' align='center' numberOfLines={1}>
          {user.display_name}
        </Text>
        {hasOwnHandle ? (
          <Text type='subhead' color='textSecondary' numberOfLines={1}>
            @{user.login}
          </Text>
        ) : null}
        {user.description ? (
          <Text
            type='subhead'
            color='textSecondary'
            align='center'
            numberOfLines={3}
            style={styles.description}
          >
            {user.description}
          </Text>
        ) : null}
      </View>

      <WatchLiveButton login={user.login} />

      <SegmentedControl
        items={[{ label: 'Videos' }, { label: 'Clips' }]}
        currentIndex={activeTab === 'vods' ? 0 : 1}
        onChange={index => onTabChange(index === 0 ? 'vods' : 'clips')}
      />
    </View>
  );
}

function getItemKey(item: ProfileListItem) {
  if (item.kind === 'chatStats') {
    return item.kind;
  }

  return item.kind === 'clip' ? item.clip.id : item.vod.id;
}

interface MediaCardProps {
  width: number;
  thumbnail: string;
  duration: string;
  title: string;
  meta: string;
  detail?: string;
  onPress: () => void;
}

function MediaCard({
  width,
  thumbnail,
  duration,
  title,
  meta,
  detail,
  onPress,
}: MediaCardProps) {
  return (
    <Button label={title} onPress={onPress} style={[styles.card, { width }]}>
      <View>
        <Image
          source={thumbnail}
          cacheVariant='thumbnail'
          style={styles.thumbnail}
          containerStyle={styles.thumbnail}
          contentFit='cover'
          transition={150}
        />
        <View style={styles.durationBadge}>
          <Text type='caption' weight='semibold' tabular>
            {duration}
          </Text>
        </View>
      </View>

      <View style={styles.cardText}>
        <Text type='body' weight='semibold' numberOfLines={2}>
          {title}
        </Text>
        <Text type='subhead' color='textSecondary' tabular numberOfLines={1}>
          {meta}
        </Text>
        {detail ? (
          <Text type='subhead' color='textSecondary' numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
    </Button>
  );
}

const VodCard = memo(function VodCard({
  vod,
  width,
  fallbackImage,
}: {
  vod: TwitchVideo;
  width: number;
  fallbackImage: string;
}) {
  const handleView = useCallback(() => {
    router.push(`/streams/vod/${encodeURIComponent(vod.id)}`);
  }, [vod.id]);

  return (
    <MediaCard
      width={width}
      thumbnail={getVodThumbnailUrl(vod, fallbackImage)}
      duration={formatVodDuration(vod.duration)}
      title={vod.title || 'Untitled broadcast'}
      meta={`${formatViewCount(vod.view_count)} views · ${formatRelativeAge(vod.published_at || vod.created_at)}`}
      onPress={handleView}
    />
  );
});

const ClipCard = memo(function ClipCard({
  clip,
  width,
}: {
  clip: TwitchClip;
  width: number;
}) {
  const handleView = useCallback(() => {
    router.push(`/streams/clip/${encodeURIComponent(clip.id)}`);
  }, [clip.id]);

  return (
    <MediaCard
      width={width}
      thumbnail={getClipThumbnailUrl(clip)}
      duration={formatDuration(clip.duration)}
      title={clip.title || 'Untitled clip'}
      meta={`${formatViewCount(clip.view_count)} views · ${formatRelativeAge(clip.created_at)}`}
      detail={`Clipped by ${clip.creator_name}`}
      onPress={handleView}
    />
  );
});

function MediaCardSkeleton({ width }: { width: number }) {
  return (
    <View style={[styles.card, { width }]}>
      <Skeleton style={styles.thumbnail} />
      <View style={styles.cardText}>
        <Skeleton style={styles.skeletonTitle} />
        <Skeleton style={styles.skeletonMeta} />
      </View>
    </View>
  );
}

interface ProfileTabEmptyStateProps {
  activeTab: ProfileTab;
  cardWidth: number;
  isError: boolean;
  isLoading: boolean;
  onRetry: () => void;
}

function ProfileTabEmptyState({
  activeTab,
  cardWidth,
  isError,
  isLoading,
  onRetry,
}: ProfileTabEmptyStateProps) {
  const isVods = activeTab === 'vods';

  if (isLoading) {
    return (
      <View>
        <MediaCardSkeleton width={cardWidth} />
        <MediaCardSkeleton width={cardWidth} />
      </View>
    );
  }

  if (isError) {
    return (
      <EmptyState
        iconName='exclamationmark.triangle'
        heading={isVods ? "Couldn't load videos" : "Couldn't load clips"}
        content='Check your connection and try again.'
        button='Try again'
        buttonOnPress={onRetry}
        style={styles.tabState}
      />
    );
  }

  return (
    <EmptyState
      iconName={isVods ? 'play.rectangle' : 'scissors'}
      heading={isVods ? 'No past broadcasts' : 'No clips yet'}
      content={
        isVods
          ? 'Past broadcasts appear here.'
          : 'Clips people make on this channel appear here.'
      }
      style={styles.tabState}
    />
  );
}

function StreamerProfileSkeleton({ cardWidth }: { cardWidth: number }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      scrollEnabled={false}
      style={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.identity}>
          <Skeleton style={styles.avatar} />
          <Skeleton style={styles.skeletonName} />
          <Skeleton style={styles.skeletonMeta} />
        </View>
      </View>
      <MediaCardSkeleton width={cardWidth} />
      <MediaCardSkeleton width={cardWidth} />
    </ScrollView>
  );
}

export function StreamerProfileScreen({ id }: StreamerProfileScreenProps) {
  const listRef = useRef<FlashListRef<ProfileListItem>>(null);
  const { width: windowWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<ProfileTab>('vods');

  useScrollToTop(listRef);

  const {
    data: user,
    isError: isUserError,
    isLoading: isUserLoading,
    refetch: refetchUser,
  } = useQuery({ ...userQueryOptions(id), enabled: Boolean(id) });

  useQuery({
    ...streamQueryOptions(id),
    enabled: Boolean(id),
    notifyOnChangeProps: [],
  });

  const broadcasterId = user?.id ?? '';

  const { handleLoadMore, isTabError, isTabLoading, items, refetchTab } =
    useStreamerProfileTab({ activeTab, broadcasterId });

  const { data: chatStats } = useQuery({
    ...streamElementsChatStatsQueryOptions(user?.login ?? ''),
    enabled: Boolean(user?.login),
  });

  const isWideWindow = windowWidth >= 820;

  const cardWidth = isWideWindow
    ? Math.min(420, (windowWidth - theme.space16 * 3) / 2)
    : windowWidth - theme.space16 * 2;

  const columns = isWideWindow ? WIDE_COLUMN_COUNT : 1;

  const vodFallbackImage =
    user?.offline_image_url ?? user?.profile_image_url ?? '';

  const listItems = useMemo((): ProfileListItem[] => {
    if (!chatStats || items.length === 0) {
      return items;
    }

    return [
      ...items.slice(0, ITEMS_ABOVE_CHAT_STATS),
      { kind: 'chatStats', stats: chatStats },
      ...items.slice(ITEMS_ABOVE_CHAT_STATS),
    ];
  }, [chatStats, items]);

  const listExtraData = useMemo<ProfileListExtraData>(
    () => ({ activeTab }),
    [activeTab],
  );

  const renderItem: ListRenderItem<ProfileListItem> = useCallback(
    ({ item }) => {
      if (item.kind === 'chatStats') {
        return (
          <View style={styles.chatStats}>
            <ProfileChatStats stats={item.stats} />
          </View>
        );
      }

      if (item.kind === 'clip') {
        return <ClipCard clip={item.clip} width={cardWidth} />;
      }

      return (
        <VodCard
          vod={item.vod}
          width={cardWidth}
          fallbackImage={vodFallbackImage}
        />
      );
    },
    [cardWidth, vodFallbackImage],
  );

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refetchTab().finally(() => setIsRefreshing(false));
  }, [refetchTab]);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [activeTab]);

  const handleShare = useCallback(() => {
    if (!user) {
      return;
    }

    void shareDeepLink({
      kind: 'streamer',
      login: user.login,
      displayName: user.display_name,
    });
  }, [user]);

  if (isUserLoading) {
    return <StreamerProfileSkeleton cardWidth={cardWidth} />;
  }

  if (isUserError || !user) {
    return (
      <EmptyState
        iconName='person.crop.circle.badge.questionmark'
        heading='Streamer not found'
        content='Could not load this channel.'
        button='Try again'
        buttonOnPress={() => refetchUser()}
      />
    );
  }

  const listHeader = (
    <StreamerProfileHeader
      {...{
        activeTab,
        onTabChange: setActiveTab,
        user,
      }}
    />
  );

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Button
              label={`Share ${user.display_name}`}
              onPress={handleShare}
              style={styles.shareButton}
            >
              <SymbolView
                name='square.and.arrow.up'
                size={18}
                tintColor={theme.color.textSecondary}
              />
            </Button>
          ),
        }}
      />
      <FlashList<ProfileListItem>
        ref={listRef}
        data={listItems}
        extraData={listExtraData}
        key={`columns-${columns}`}
        numColumns={columns}
        contentInsetAdjustmentBehavior='automatic'
        indicatorStyle='white'
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <>
            <ProfileTabEmptyState
              activeTab={activeTab}
              cardWidth={cardWidth}
              isError={isTabError}
              isLoading={isTabLoading}
              onRetry={() => refetchTab()}
            />
            {chatStats && !isTabLoading ? (
              <View style={styles.chatStats}>
                <ProfileChatStats stats={chatStats} />
              </View>
            ) : null}
          </>
        }
        renderItem={renderItem}
        keyExtractor={getItemKey}
        overrideItemLayout={(layout, item) => {
          layout.span = item.kind === 'chatStats' ? columns : 1;
        }}
        getItemType={item => item.kind}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshing={isRefreshing}
        onRefresh={handleRefresh}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shareButton: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatar: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 88,
    overflow: 'hidden',
    width: 88,
  },
  card: {
    alignSelf: 'center',
    marginBottom: theme.space24,
  },
  cardText: {
    gap: 2,
    paddingTop: theme.space12,
  },
  chatStats: {
    paddingHorizontal: theme.space16,
  },
  container: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
  description: {
    marginTop: theme.space8,
    maxWidth: 360,
  },
  durationBadge: {
    backgroundColor: theme.color.scrim,
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    bottom: theme.space8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    position: 'absolute',
    right: theme.space8,
  },
  header: {
    gap: theme.space24,
    paddingBottom: theme.space16,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space8,
  },
  identity: {
    alignItems: 'center',
    gap: theme.space4,
  },
  listContent: {
    paddingBottom: theme.space32,
  },
  skeletonMeta: {
    height: 11,
    width: 120,
  },
  skeletonName: {
    height: 22,
    marginTop: theme.space8,
    width: 160,
  },
  skeletonTitle: {
    height: 13,
    width: '80%',
  },
  tabState: {
    paddingTop: theme.space24,
  },
  thumbnail: {
    aspectRatio: 16 / 9,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    width: '100%',
  },
});
