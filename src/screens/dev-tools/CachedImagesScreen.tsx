import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { useSelector } from '@legendapp/state/react';

import { ActionButton } from '@app/components/action-button/ActionButton';
import {
  FlashList,
  type FlashListRef,
  type ListRenderItem,
} from '@app/components/flash-list/FlashList';
import { Image } from '@app/components/image/Image';
import { SegmentedControl } from '@app/components/segmented-control/SegmentedControl';
import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { Text } from '@app/components/ui/text/Text';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import {
  clearPaints,
  clearSevenTvBadges,
} from '@app/store/chat/actions/cosmetics';
import { chatStore$ } from '@app/store/chat/observables/chat-store';
import { usePaints } from '@app/store/chat/react/selectors';
import { theme } from '@app/styles/themes';
import { clearImageCache } from '@app/utils/image/clearImageCache';
import {
  getCacheDirectoryPath,
  listCachedImages,
} from '@app/utils/image/imageCache';

function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return '0 B';
  }

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`;
}

interface CachedItem {
  id: string;
  title: string;
  detail: string;
  imageUrl?: string;
  color?: string;
}

interface CacheTab {
  label: string;
  items: CachedItem[];
  summary: string;
  clear: () => void | Promise<void>;
}

const renderCachedItem: ListRenderItem<CachedItem> = ({ item }) => (
  <View style={styles.item}>
    {item.imageUrl ? (
      <Image
        source={{ uri: item.imageUrl }}
        style={styles.thumbnail}
        containerStyle={styles.thumbnail}
        contentFit='contain'
      />
    ) : (
      <View
        style={[
          styles.thumbnail,
          { backgroundColor: item.color ?? theme.color.surfaceElevated },
        ]}
      />
    )}
    <View style={styles.itemInfo}>
      <Text numberOfLines={1}>{item.title}</Text>
      <Text type='footnote' color='textSecondary'>
        {item.detail}
      </Text>
      <Text
        type='caption'
        variant='mono'
        color='textSecondary'
        numberOfLines={1}
        selectable
      >
        {item.id}
      </Text>
    </View>
  </View>
);

export function CachedImagesScreen() {
  const [tabIndex, setTabIndex] = useState(0);
  const [, setRefreshKey] = useState(0);
  const listRef = useRef<FlashListRef<CachedItem>>(null);

  useScrollToTop(listRef);

  const badges = Object.values(useSelector(chatStore$.badges));
  const paints = Object.values(usePaints());
  const images = listCachedImages();

  const refresh = () => setRefreshKey(key => key + 1);

  const tabs: CacheTab[] = [
    {
      label: 'Images',
      items: images.map(image => ({
        id: image.uri,
        title: image.uri.split('/').pop() ?? image.name,
        detail: formatBytes(image.size),
        imageUrl: image.uri,
      })),
      summary: `${images.length} images, ${formatBytes(
        images.reduce((total, image) => total + image.size, 0),
      )}`,
      clear: clearImageCache,
    },
    {
      label: 'Badges',
      items: badges.map(badge => ({
        id: badge.id,
        title: badge.title,
        detail: [badge.type, badge.provider].filter(Boolean).join(' · '),
        imageUrl: badge.url,
      })),
      summary: `${badges.length} badges`,
      clear: clearSevenTvBadges,
    },
    {
      label: 'Paints',
      items: paints.map(paint => ({
        id: paint.id,
        title: paint.name || 'Unnamed paint',
        detail: paint.function.replaceAll('_', ' ').toLowerCase(),
        color: paint.color
          ? `#${paint.color.toString(16).padStart(8, '0')}`
          : undefined,
      })),
      summary: `${paints.length} paints`,
      clear: clearPaints,
    },
  ];

  const tab = tabs[tabIndex]!;

  const handleClear = () => {
    Alert.alert(`Clear ${tab.summary}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => void Promise.resolve(tab.clear()).then(refresh),
      },
    ]);
  };

  return (
    <FlashList
      ref={listRef}
      data={tab.items}
      contentInsetAdjustmentBehavior='automatic'
      renderItem={renderCachedItem}
      keyExtractor={item => item.id}
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <View style={styles.header}>
          <SegmentedControl
            items={tabs}
            currentIndex={tabIndex}
            onChange={setTabIndex}
          />
          <Text type='footnote' color='textSecondary' selectable>
            {tabIndex === 0
              ? `${tab.summary}\n${getCacheDirectoryPath()}`
              : tab.summary}
          </Text>
          <View style={styles.actions}>
            <ActionButton
              title='Refresh'
              variant='secondary'
              size='small'
              onPress={refresh}
            />
            <ActionButton
              title='Clear'
              variant='secondary'
              size='small'
              disabled={tab.items.length === 0}
              onPress={handleClear}
            />
          </View>
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          heading={`No cached ${tab.label.toLowerCase()}`}
          iconName='photo'
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: theme.space8,
  },
  header: {
    gap: theme.space12,
    paddingBottom: theme.space16,
  },
  item: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    paddingVertical: theme.space8,
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
  },
  listContent: {
    padding: theme.space16,
  },
  thumbnail: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    height: 48,
    width: 48,
  },
});
