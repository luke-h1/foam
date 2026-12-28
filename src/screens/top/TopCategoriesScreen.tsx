import { type ReactElement, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ListRenderItem } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';

import { CategoryCard } from '@app/components/category-card/CategoryCard';
import { CategoryCardSkeleton } from '@app/components/category-card/CategoryCardSkeleton';
import {
  FlashList,
  type FlashListRef,
} from '@app/components/flash-list/FlashList';
import { useFlattenedInfiniteQuery } from '@app/hooks/use-flattened-infinite-query';
import { useInfiniteQueryLoadMore } from '@app/hooks/use-infinite-query-load-more';
import { usePullToRefresh } from '@app/hooks/use-pull-to-refresh';
import { useRefetchOnForeground } from '@app/hooks/use-refetch-on-foreground';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { useSideInsetContentStyle } from '@app/hooks/use-side-inset-content-style';
import { topCategoriesInfiniteQueryOptions } from '@app/lib/react-query/queries/twitch';
import { theme } from '@app/styles/themes';
import type { Category } from '@app/types/twitch/category';

import { TopSceneMessage } from './components/TopSceneMessage';
import { getCategoryGridColumns } from './util/getCategoryGridColumns';

const SKELETON_DATA = Array.from({ length: 9 });

const renderTopCategoryItem: ListRenderItem<Category> = ({ item }) => (
  <CategoryCard category={item} />
);

const renderTopCategorySkeletonItem: ListRenderItem<unknown> = () => (
  <CategoryCardSkeleton />
);

export function TopCategoriesScreen({ header }: { header: ReactElement }) {
  const listRef = useRef<FlashListRef<Category>>(null);
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const numColumns = getCategoryGridColumns({
    horizontalInsets: insets.left + insets.right,
    windowWidth,
  });

  useScrollToTop(listRef);

  const {
    data: categories,
    fetchNextPage,
    refetch,
    hasNextPage,
    isLoading,
    isFetching,
    isError,
    isFetchingNextPage,
  } = useInfiniteQuery({
    ...topCategoriesInfiniteQueryOptions(),
  });

  useRefetchOnForeground({
    refetch,
  });

  const handleLoadMore = useInfiniteQueryLoadMore({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  const { onRefresh, refreshing } = usePullToRefresh(refetch);

  const allCategories = useFlattenedInfiniteQuery(categories?.pages);
  const showSkeleton = isLoading || (isFetching && allCategories.length === 0);

  const contentContainerStyle = useSideInsetContentStyle(styles.listContent);

  const gridHeader = <View style={styles.gridHeader}>{header}</View>;

  if (showSkeleton) {
    return (
      <FlashList
        style={styles.wrapper}
        ListHeaderComponent={gridHeader}
        getItemType={() => 'category-skeleton'}
        contentInsetAdjustmentBehavior='automatic'
        data={SKELETON_DATA}
        keyExtractor={(_, idx) => `skeleton-${idx}`}
        numColumns={numColumns}
        renderItem={renderTopCategorySkeletonItem}
        contentContainerStyle={contentContainerStyle}
      />
    );
  }

  if (isError && allCategories.length === 0) {
    return (
      <TopSceneMessage
        header={header}
        iconName='exclamationmark.triangle'
        heading="Couldn't load categories"
        button='Try again'
        buttonOnPress={onRefresh}
      />
    );
  }

  if (allCategories.length === 0) {
    return (
      <TopSceneMessage
        header={header}
        iconName='square.grid.2x2'
        heading='No categories'
        button='Refresh'
        buttonOnPress={onRefresh}
      />
    );
  }

  return (
    <FlashList<Category>
      style={styles.wrapper}
      testID='top-categories-list'
      ref={listRef}
      ListHeaderComponent={gridHeader}
      data={allCategories}
      numColumns={numColumns}
      contentInsetAdjustmentBehavior='automatic'
      getItemType={() => 'category-card'}
      contentContainerStyle={contentContainerStyle}
      renderItem={renderTopCategoryItem}
      keyExtractor={item => item.id}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.4}
      onRefresh={onRefresh}
      refreshing={refreshing}
    />
  );
}

const styles = StyleSheet.create({
  gridHeader: {
    marginBottom: theme.space8,
    marginHorizontal: -theme.space8,
  },
  listContent: {
    paddingBottom: theme.space16,
    paddingHorizontal: theme.space8,
  },
  wrapper: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
});
