import { type ReactElement, useCallback, useRef, useState } from 'react';
import {
  ScrollView,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';

import type { ListRenderItem } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';

import {
  FlashList,
  type FlashListRef,
} from '@app/components/flash-list/FlashList';
import { LiveStreamCard } from '@app/components/live-stream-card/LiveStreamCard';
import { LiveStreamCardSkeletons } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { useStreamProfilePictures } from '@app/hooks/queries/use-stream-profile-pictures';
import { useDebouncedCallback } from '@app/hooks/use-debounced-callback';
import { useFlattenedInfiniteQuery } from '@app/hooks/use-flattened-infinite-query';
import { useInfiniteQueryLoadMore } from '@app/hooks/use-infinite-query-load-more';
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
  const [refreshing, setRefreshing] = useState<boolean>(false);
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch().finally(() => setRefreshing(false));
  }, [refetch]);

  const renderItem: ListRenderItem<TwitchStream> = useCallback(
    ({ item }) => <LiveStreamCard stream={item} layout={streamListLayout} />,
    [streamListLayout],
  );

  const flattenedStreams = useFlattenedInfiniteQuery(streams?.pages);

  const allStreams = useStreamProfilePictures(
    flattenedStreams,
    streamListLayout === 'media',
  );

  const showSkeleton = isLoading || (isFetching && allStreams.length === 0);

  if (showSkeleton) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior='automatic'
        scrollEnabled={false}
        contentContainerStyle={contentContainerStyle}
        style={styles.container}
      >
        {header}
        <LiveStreamCardSkeletons layout={streamListLayout} />
      </ScrollView>
    );
  }

  if (isError && allStreams.length === 0) {
    return (
      <TopSceneMessage
        header={header}
        iconName='exclamationmark.triangle'
        heading="Couldn't load top streams"
        content='Check your connection and try again.'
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
        heading='No streams right now'
        content='Nobody is live on Twitch top streams. Refresh to try again.'
        button='Refresh'
        buttonOnPress={onRefresh}
      />
    );
  }

  return (
    <TopStreamsList
      header={header}
      debouncedHandleLoadMore={debouncedHandleLoadMore}
      listRef={listRef}
      contentContainerStyle={contentContainerStyle}
      onRefresh={onRefresh}
      refreshing={refreshing}
      remainingStreams={allStreams}
      renderItem={renderItem}
    />
  );
}

interface TopStreamsListProps {
  header: ReactElement;
  debouncedHandleLoadMore: () => void;
  listRef: React.RefObject<FlashListRef<TwitchStream> | null>;
  onRefresh: () => void;
  refreshing: boolean;
  remainingStreams: TwitchStream[];
  renderItem: ListRenderItem<TwitchStream>;
  contentContainerStyle: StyleProp<ViewStyle>;
}

function TopStreamsList({
  header,
  debouncedHandleLoadMore,
  listRef,
  onRefresh,
  refreshing,
  remainingStreams,
  renderItem,
  contentContainerStyle,
}: TopStreamsListProps) {
  return (
    <FlashList
      style={styles.container}
      testID='top-streams-list'
      ref={listRef}
      ListHeaderComponent={header}
      onLoad={markFirstScreenInteractive}
      contentInsetAdjustmentBehavior='automatic'
      data={remainingStreams}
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
    backgroundColor: theme.color.background.dark,
    flex: 1,
  },
  listContent: {
    paddingBottom: theme.space20,
  },
});
