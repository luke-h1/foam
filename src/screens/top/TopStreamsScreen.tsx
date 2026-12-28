import { type ReactElement, useCallback, useRef } from 'react';
import { StyleSheet } from 'react-native';

import type { ListRenderItem } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';

import {
  FlashList,
  type FlashListRef,
} from '@app/components/flash-list/FlashList';
import { LiveStreamCard } from '@app/components/live-stream-card/LiveStreamCard';
import { LiveStreamListSkeleton } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { useStreamProfilePictures } from '@app/hooks/queries/use-stream-profile-pictures';
import { useDebouncedCallback } from '@app/hooks/use-debounced-callback';
import { useFlattenedInfiniteQuery } from '@app/hooks/use-flattened-infinite-query';
import { useInfiniteQueryLoadMore } from '@app/hooks/use-infinite-query-load-more';
import { usePullToRefresh } from '@app/hooks/use-pull-to-refresh';
import { useRefetchOnForeground } from '@app/hooks/use-refetch-on-foreground';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { useSideInsetContentStyle } from '@app/hooks/use-side-inset-content-style';
import { topStreamsInfiniteQueryOptions } from '@app/lib/react-query/queries/twitch';
import { markFirstScreenInteractive } from '@app/lib/startupMarks';
import { usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import type { TwitchStream } from '@app/types/twitch/stream';

import { TopSceneMessage } from './components/TopSceneMessage';

export function TopStreamsScreen({ header }: { header: ReactElement }) {
  const streamListLayout = usePreference('browseListLayout');
  const listRef = useRef<FlashListRef<TwitchStream>>(null);

  const contentContainerStyle = useSideInsetContentStyle(styles.listContent);

  useScrollToTop(listRef);

  const {
    data: streams,
    fetchNextPage,
    refetch,
    hasNextPage,
    isLoading,
    isError,
    isFetching,
    isFetchingNextPage,
  } = useInfiniteQuery({
    ...topStreamsInfiniteQueryOptions(),
  });

  useRefetchOnForeground({
    refetch,
  });

  const handleLoadMore = useInfiniteQueryLoadMore({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  const [debouncedHandleLoadMore] = useDebouncedCallback(handleLoadMore, 150);

  const { onRefresh, refreshing } = usePullToRefresh(refetch);

  const renderItem: ListRenderItem<TwitchStream> = useCallback(
    ({ item }) => (
      <LiveStreamCard stream={item} from='top' layout={streamListLayout} />
    ),
    [streamListLayout],
  );

  const flattenedStreams = useFlattenedInfiniteQuery(streams?.pages);

  const allStreams = useStreamProfilePictures(
    flattenedStreams,
    streamListLayout === 'media',
  );

  if (isLoading || (isFetching && allStreams.length === 0)) {
    return <LiveStreamListSkeleton header={header} layout={streamListLayout} />;
  }

  if (isError && allStreams.length === 0) {
    return (
      <TopSceneMessage
        header={header}
        iconName='exclamationmark.triangle'
        heading="Couldn't load top streams"
        button='Try again'
        buttonOnPress={onRefresh}
      />
    );
  }

  if (allStreams.length === 0) {
    return (
      <TopSceneMessage
        header={header}
        iconName='tv'
        heading='No live streams'
        button='Refresh'
        buttonOnPress={onRefresh}
      />
    );
  }

  return (
    <FlashList
      style={styles.container}
      testID='top-streams-list'
      ref={listRef}
      ListHeaderComponent={header}
      onLoad={markFirstScreenInteractive}
      contentInsetAdjustmentBehavior='automatic'
      data={allStreams}
      renderItem={renderItem}
      keyExtractor={item => item.id}
      getItemType={() => 'stream-item'}
      drawDistance={500}
      contentContainerStyle={contentContainerStyle}
      onEndReached={debouncedHandleLoadMore}
      refreshing={refreshing}
      onEndReachedThreshold={0.3}
      onRefresh={onRefresh}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
  listContent: {
    paddingBottom: theme.space16,
  },
});
