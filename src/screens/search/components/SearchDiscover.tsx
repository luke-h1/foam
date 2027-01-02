import { memo, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';

import { Avatar } from '@app/components/avatar/Avatar';
import { Button } from '@app/components/button/Button';
import { CategoryCard } from '@app/components/category-card/CategoryCard';
import { CategoryCardSkeleton } from '@app/components/category-card/CategoryCardSkeleton';
import { SectionHeader } from '@app/components/section-header/SectionHeader';
import { Skeleton } from '@app/components/ui/skeleton/Skeleton';
import { Text } from '@app/components/ui/text/Text';
import { useStreamProfilePictures } from '@app/hooks/queries/use-stream-profile-pictures';
import { useFlattenedInfiniteQuery } from '@app/hooks/use-flattened-infinite-query';
import {
  topCategoriesInfiniteQueryOptions,
  topStreamsInfiniteQueryOptions,
} from '@app/lib/react-query/queries/twitch';
import { theme } from '@app/styles/themes';
import type { TwitchStream } from '@app/types/twitch/stream';
import { formatViewCountCompact } from '@app/utils/string/formatViewCount';

const RAIL_LENGTH = 15;
const AVATAR_SIZE = 64;
const SKELETON_KEYS = ['a', 'b', 'c', 'd', 'e'];

const ChannelItem = memo(function ChannelItem({
  stream,
}: {
  stream: TwitchStream;
}) {
  return (
    <Button
      label={`${stream.user_name}, live, ${formatViewCountCompact(stream.viewer_count)} watching`}
      onPressIn={() =>
        router.prefetch(`/streams/live-stream/${stream.user_login}?from=top`)
      }
      onPress={() =>
        router.push(`/streams/live-stream/${stream.user_login}?from=top`)
      }
      style={styles.channel}
    >
      <View style={styles.avatarRing}>
        <Avatar
          uri={stream.profilePicture}
          name={stream.user_name}
          size={AVATAR_SIZE}
        />
      </View>
      <Text type='footnote' weight='medium' align='center' numberOfLines={1}>
        {stream.user_name}
      </Text>
      <Text type='caption' color='textSecondary' align='center' tabular>
        {formatViewCountCompact(stream.viewer_count)}
      </Text>
    </Button>
  );
});

function ChannelSkeleton() {
  return (
    <View style={styles.channel}>
      <Skeleton style={styles.avatarSkeleton} />
      <Skeleton style={styles.lineSkeleton} />
    </View>
  );
}

export function SearchDiscover() {
  const streamsQuery = useInfiniteQuery(topStreamsInfiniteQueryOptions());
  const categoriesQuery = useInfiniteQuery(topCategoriesInfiniteQueryOptions());

  const allStreams = useFlattenedInfiniteQuery(streamsQuery.data?.pages);

  const streams = useMemo(() => allStreams.slice(0, RAIL_LENGTH), [allStreams]);

  const streamsWithAvatars = useStreamProfilePictures(streams, true);

  const allCategories = useFlattenedInfiniteQuery(categoriesQuery.data?.pages);

  const categories = useMemo(
    () => allCategories.slice(0, RAIL_LENGTH),
    [allCategories],
  );

  return (
    <View>
      {!streamsQuery.isPending && streams.length === 0 ? null : (
        <>
          <SectionHeader title='Live now' />
          {streams.length === 0 ? (
            <View style={[styles.rail, styles.skeletonRow]}>
              {SKELETON_KEYS.map(key => (
                <ChannelSkeleton key={key} />
              ))}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rail}
            >
              {/* oxlint-disable-next-line react-doctor/rn-no-scrollview-mapped-list -- capped at RAIL_LENGTH items */}
              {streamsWithAvatars.map(stream => (
                <ChannelItem key={stream.id} stream={stream} />
              ))}
            </ScrollView>
          )}
        </>
      )}

      {!categoriesQuery.isPending && categories.length === 0 ? null : (
        <>
          <SectionHeader title='Top categories' />
          {categories.length === 0 ? (
            <View style={[styles.categoryRail, styles.skeletonRow]}>
              {SKELETON_KEYS.map(key => (
                <View key={key} style={styles.tile}>
                  <CategoryCardSkeleton />
                </View>
              ))}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRail}
            >
              {/* oxlint-disable-next-line react-doctor/rn-no-scrollview-mapped-list -- capped at RAIL_LENGTH items */}
              {categories.map(category => (
                <View key={category.id} style={styles.tile}>
                  <CategoryCard category={category} />
                </View>
              ))}
            </ScrollView>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatarRing: {
    borderColor: theme.color.red,
    borderRadius: theme.radius.full,
    borderWidth: 2,
    marginBottom: theme.space4,
    padding: theme.space4,
  },
  avatarSkeleton: {
    borderRadius: theme.radius.full,
    height: AVATAR_SIZE + theme.space12,
    marginBottom: theme.space4,
    width: AVATAR_SIZE + theme.space12,
  },
  categoryRail: {
    paddingHorizontal: theme.space8,
  },
  channel: {
    alignItems: 'center',
    width: AVATAR_SIZE + 16,
  },
  lineSkeleton: {
    height: 10,
    marginTop: theme.space4,
    width: 56,
  },
  rail: {
    gap: theme.space12,
    paddingBottom: theme.space8,
    paddingHorizontal: theme.space16,
  },
  skeletonRow: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  tile: {
    width: 112,
  },
});
