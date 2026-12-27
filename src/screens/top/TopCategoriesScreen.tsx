import { type ReactElement, type RefObject, useCallback, useRef } from 'react';
import {
  type StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useObservable, useSelector } from '@legendapp/state/react';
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
import { useRefetchOnForeground } from '@app/hooks/use-refetch-on-foreground';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { useSideInsetContentStyle } from '@app/hooks/use-side-inset-content-style';
import { topCategoriesInfiniteQueryOptions } from '@app/lib/react-query/queries/twitch';
import { theme } from '@app/styles/themes';
import type { Category } from '@app/types/twitch/category';

import { TopSceneMessage } from './components/TopSceneMessage';
import { getCategoryGridColumns } from './util/getCategoryGridColumns';

const SKELETON_COUNT = 9;
const SKELETON_DATA = Array.from({ length: SKELETON_COUNT });
const TOP_CATEGORY_SKELETON_KEY_PREFIX = 'skeleton-';

const renderTopCategoryItem: ListRenderItem<Category> = ({ item }) => (
  <CategoryCard category={item} />
);

const renderTopCategorySkeletonItem: ListRenderItem<unknown> = () => (
  <CategoryCardSkeleton />
);

export function TopCategoriesScreen({ header }: { header: ReactElement }) {
  const refreshing$ = useObservable(false);
  const refreshing = useSelector(refreshing$);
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

  const onRefresh = useCallback(async () => {
    refreshing$.set(true);
    await refetch();
    refreshing$.set(false);
  }, [refetch, refreshing$]);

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
        keyExtractor={(_, idx) => `${TOP_CATEGORY_SKELETON_KEY_PREFIX}${idx}`}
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
        content='Check your connection and try again.'
        button='Try again'
        buttonOnPress={() => void onRefresh()}
      />
    );
  }

  if (allCategories.length === 0) {
    return (
      <TopSceneMessage
        header={header}
        iconName='square.grid.2x2'
        heading='No categories right now'
        content='Twitch returned no top categories. Refresh to try again.'
        button='Refresh'
        buttonOnPress={() => void onRefresh()}
      />
    );
  }

  return (
    <TopCategoriesList
      allCategories={allCategories}
      header={gridHeader}
      listRef={listRef}
      numColumns={numColumns}
      onEndReached={handleLoadMore}
      onRefresh={onRefresh}
      refreshing={refreshing}
      renderTopCategoryItem={renderTopCategoryItem}
      contentContainerStyle={contentContainerStyle}
    />
  );
}

interface TopCategoriesListProps {
  allCategories: Category[];
  header: ReactElement;
  listRef: RefObject<FlashListRef<Category> | null>;
  numColumns: number;
  onEndReached: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  renderTopCategoryItem: ListRenderItem<Category>;
  contentContainerStyle: StyleProp<ViewStyle>;
}

function TopCategoriesList({
  allCategories,
  header,
  listRef,
  numColumns,
  onEndReached,
  onRefresh,
  refreshing,
  renderTopCategoryItem,
  contentContainerStyle,
}: TopCategoriesListProps) {
  return (
    <FlashList<Category>
      style={styles.wrapper}
      testID='top-categories-list'
      ref={listRef}
      ListHeaderComponent={header}
      data={allCategories}
      numColumns={numColumns}
      contentInsetAdjustmentBehavior='automatic'
      getItemType={() => 'category-card'}
      contentContainerStyle={contentContainerStyle}
      renderItem={renderTopCategoryItem}
      keyExtractor={item => item.id}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      onRefresh={onRefresh}
      refreshing={refreshing}
    />
  );
}

const GRID_PADDING = 10;

const styles = StyleSheet.create({
  gridHeader: {
    marginBottom: theme.space8,
    marginHorizontal: -GRID_PADDING,
  },
  listContent: {
    paddingBottom: theme.space20,
    paddingHorizontal: GRID_PADDING,
  },
  wrapper: {
    backgroundColor: theme.color.background.dark,
    flex: 1,
  },
});
