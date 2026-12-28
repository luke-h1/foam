import { type FC, memo, useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';

import { Button } from '@app/components/button/Button';
import { BOX_ART_SOURCE_SIZE } from '@app/components/category-card/constants';
import {
  FlashList,
  type FlashListRef,
  type ListRenderItem,
} from '@app/components/flash-list/FlashList';
import { Image } from '@app/components/image/Image';
import { LiveStreamCard } from '@app/components/live-stream-card/LiveStreamCard';
import { LiveStreamCardSkeletons } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Skeleton } from '@app/components/ui/skeleton/Skeleton';
import { Text } from '@app/components/ui/text/Text';
import { useStreamProfilePictures } from '@app/hooks/queries/use-stream-profile-pictures';
import { useFlattenedInfiniteQuery } from '@app/hooks/use-flattened-infinite-query';
import { useInfiniteQueryLoadMore } from '@app/hooks/use-infinite-query-load-more';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import {
  categoryQueryOptions,
  streamsByCategoryInfiniteQueryOptions,
} from '@app/lib/react-query/queries/twitch';
import {
  type StreamListLayout,
  usePreference,
} from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import type { Category } from '@app/types/twitch/category';
import type { TwitchStream } from '@app/types/twitch/stream';
import { shareDeepLink } from '@app/utils/sharing/shareDeepLink';
import { formatViewCountCompact } from '@app/utils/string/formatViewCount';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';

interface CategoryStreamsHeaderProps {
  category: Category;
  totalViewers: number;
}

const CategoryStreamsHeader = memo(function CategoryStreamsHeader({
  category,
  totalViewers,
}: CategoryStreamsHeaderProps) {
  return (
    <View style={styles.hero}>
      <Image
        source={getTwitchThumbnailUrl(
          category.box_art_url,
          BOX_ART_SOURCE_SIZE,
        )}
        style={styles.boxArt}
        containerStyle={styles.boxArt}
      />
      <View style={styles.heroText}>
        <Text type='title' numberOfLines={3}>
          {category.name}
        </Text>
        <Text
          type='subhead'
          color='textSecondary'
          tabular
          testID='category-viewer-count'
        >
          {`${formatViewCountCompact(totalViewers)} watching`}
        </Text>
      </View>
    </View>
  );
});

function CategorySkeleton({ layout }: { layout: StreamListLayout }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      scrollEnabled={false}
      style={styles.container}
    >
      <View style={styles.hero}>
        <Skeleton style={styles.boxArt} />
        <View style={styles.heroText}>
          <Skeleton style={styles.titleSkeleton} />
          <Skeleton style={styles.metaSkeleton} />
        </View>
      </View>
      <LiveStreamCardSkeletons layout={layout} />
    </ScrollView>
  );
}

interface CategoryScreenProps {
  id: string;
}

export const CategoryScreen: FC<CategoryScreenProps> = ({ id }) => {
  const flashListRef = useRef<FlashListRef<TwitchStream>>(null);
  const insets = useSafeAreaInsets();

  const listContentStyle = useMemo(
    () => ({
      paddingBottom: theme.space16,
      paddingLeft: insets.left,
      paddingRight: insets.right,
    }),
    [insets.left, insets.right],
  );
  const streamListLayout = usePreference('browseListLayout');

  useScrollToTop(flashListRef);

  const {
    data: category,
    isLoading: isCategoryLoading,
    isError: isCategoryError,
    refetch: refetchCategory,
  } = useQuery(categoryQueryOptions(id));

  const {
    data: streams,
    fetchNextPage,
    refetch,
    hasNextPage,
    isLoading: isLoadingStreams,
    isError: isErrorStreams,
    isFetchingNextPage,
  } = useInfiniteQuery(streamsByCategoryInfiniteQueryOptions(id));

  const handleLoadMore = useInfiniteQueryLoadMore({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  const flattenedStreams = useFlattenedInfiniteQuery(streams?.pages);

  const allStreams = useStreamProfilePictures(
    flattenedStreams,
    streamListLayout === 'media',
  );

  const totalViewers = useMemo(
    () => allStreams.reduce((acc, stream) => acc + stream.viewer_count, 0),
    [allStreams],
  );

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refetch().finally(() => setIsRefreshing(false));
  }, [refetch]);

  const handleRetry = useCallback(() => {
    void refetchCategory();
    void refetch();
  }, [refetch, refetchCategory]);

  const handleShare = useCallback(() => {
    if (!category) {
      return;
    }

    void shareDeepLink({
      kind: 'category',
      id: category.id,
      name: category.name,
    });
  }, [category]);

  const headerRight = useCallback(
    () => (
      <Button
        label={`Share ${category?.name}`}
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
    [category?.name, handleShare],
  );

  const renderItem: ListRenderItem<TwitchStream> = useCallback(
    ({ item }) => (
      <LiveStreamCard
        stream={item}
        layout={streamListLayout}
        showCategory={false}
      />
    ),
    [streamListLayout],
  );

  if (isCategoryLoading || isLoadingStreams || (!streams && !isErrorStreams)) {
    return <CategorySkeleton layout={streamListLayout} />;
  }

  if (isCategoryError || isErrorStreams) {
    return (
      <EmptyState
        iconName='exclamationmark.triangle'
        heading="Couldn't load this category"
        content='Check your connection and try again.'
        button='Try again'
        buttonOnPress={handleRetry}
      />
    );
  }

  if (!category) {
    return (
      <EmptyState
        iconName='square.grid.2x2'
        heading='Category not found'
        content='This category may have been renamed or removed.'
      />
    );
  }

  if (allStreams.length === 0) {
    return (
      <EmptyState
        iconName='moon.zzz'
        heading='Nobody is live'
        content={`No one is streaming ${category.name} right now.`}
        button='Refresh'
        buttonOnPress={handleRefresh}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          ...(process.env.EXPO_OS === 'android' && { title: category.name }),
          headerRight,
        }}
      />
      <FlashList<TwitchStream>
        ref={flashListRef}
        data={allStreams}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        drawDistance={500}
        getItemType={() => 'category-stream'}
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={listContentStyle}
        ListHeaderComponent={
          <CategoryStreamsHeader
            category={category}
            totalViewers={totalViewers}
          />
        }
        onEndReachedThreshold={0.3}
        onEndReached={handleLoadMore}
        refreshing={isRefreshing}
        onRefresh={handleRefresh}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  shareButton: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  container: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
  hero: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: theme.space16,
    paddingBottom: theme.space16,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space8,
  },
  boxArt: {
    aspectRatio: 3 / 4,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    width: 108,
  },
  heroText: {
    flex: 1,
    gap: theme.space4,
    minWidth: 0,
  },
  titleSkeleton: {
    height: 24,
    width: '70%',
  },
  metaSkeleton: {
    height: 12,
    width: 96,
  },
});
