import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LegendListRef } from '@legendapp/list/react-native';
import { LegendList } from '@legendapp/list/react-native';

import { getSheetSideInsets } from '@app/components/bottom-sheet/util/getSheetSideInsets';
import { useEmoteSheet } from '@app/components/chat/components/emote-sheet/hooks/use-emote-sheet';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import { ChatSheet } from '../sheet/ChatSheet';
import { useChatSheet } from '../sheet/hooks/use-chat-sheet';
import type { ChatSheetLayout } from '../sheet/util/chatSheetLayout';
import { EmoteSearchFilter } from './EmoteSearchFilter';
import { emoteSheetStyles as styles } from './EmoteSheet.styles';
import { renderSetRailItem } from './EmoteSheetSetRailItem';
import { ProviderChip } from './ProviderChip';
import type { EmoteMenuListItem } from './util/emoteMenuData';
import {
  EMOTE_CELL_GAP,
  EMOTE_SHEET_DETENT,
  EMOTE_SHEET_HEADER_HEIGHT,
  EMOTE_SHEET_LANDSCAPE_DETENT,
} from './util/emoteSheetLayout';
import { emoteSheetScrollActivity } from './util/emoteSheetScrollActivity';
import type { EmotePickerItem } from './util/emoteSheetTypes';

const PORTRAIT_SHEET_LAYOUT: ChatSheetLayout = {
  fraction: EMOTE_SHEET_DETENT,
  kind: 'fraction',
};

const LANDSCAPE_SHEET_LAYOUT: ChatSheetLayout = {
  fraction: EMOTE_SHEET_LANDSCAPE_DETENT,
  kind: 'fraction',
};

const keyExtractor = (item: EmoteMenuListItem) => item.key;
const getItemType = (item: EmoteMenuListItem) => item.type;

interface EmoteSheetProps {
  onDismiss: () => void;
  onEmoteSelect?: (item: EmotePickerItem) => void;
}

export function EmoteSheet({ onDismiss, onEmoteSelect }: EmoteSheetProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const bottomInset = safeAreaInsets.bottom;
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const isLandscape = windowWidth > windowHeight;

  const { left: leftInset, right: rightInset } = getSheetSideInsets({
    left: safeAreaInsets.left,
    platform: Platform.OS,
    right: safeAreaInsets.right,
    windowWidth,
  });
  const emoteListRef = useRef<LegendListRef>(null);
  const { requestClose, sheetRef } = useChatSheet();
  const [layoutWidth, setLayoutWidth] = useState(0);

  const sheet = useEmoteSheet({
    onDismiss,
    onEmoteSelect: item => {
      onEmoteSelect?.(item);
      requestClose();
    },
    emoteListRef,
    layoutWidth,
    horizontalInset: leftInset + rightInset,
  });

  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0) {
      setLayoutWidth(current => (current === nextWidth ? current : nextWidth));
    }
  }, []);

  const emoteRowSize = sheet.cellSize + EMOTE_CELL_GAP;

  const getFixedItemSize = useCallback(
    (_item: EmoteMenuListItem, _index: number, type: string | undefined) =>
      type === 'header' ? EMOTE_SHEET_HEADER_HEIGHT : emoteRowSize,
    [emoteRowSize],
  );

  const hasSetRail = sheet.filteredSets.length > 1;

  const listContentStyle = useMemo(
    () => [
      styles.listContent,
      {
        paddingBottom: theme.space36 + (hasSetRail ? 0 : bottomInset),
        paddingLeft: 16 + leftInset,
        paddingRight: 16 + rightInset,
      },
    ],
    [hasSetRail, bottomInset, leftInset, rightInset],
  );

  const setRailExtraData = useMemo(
    () => ({
      activeSetId: sheet.activeSetId,
      onScrollToSet: sheet.handleScrollToSet,
    }),
    [sheet.activeSetId, sheet.handleScrollToSet],
  );

  return (
    <ChatSheet
      ref={sheetRef}
      onDismiss={sheet.handleDismiss}
      layout={isLandscape ? LANDSCAPE_SHEET_LAYOUT : PORTRAIT_SHEET_LAYOUT}
      testID='chat-emote-sheet'
    >
      <View onLayout={handleContainerLayout} style={styles.container}>
        <View style={[styles.header, isLandscape && styles.headerLandscape]}>
          <ScrollView
            horizontal
            keyboardShouldPersistTaps='always'
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.providerBarContent}
            style={[
              styles.providerBar,
              isLandscape && styles.providerBarLandscape,
            ]}
          >
            {/* oxlint-disable-next-line react-doctor/rn-no-scrollview-mapped-list -- bounded set of provider tabs */}
            {sheet.providers.map(provider => (
              <ProviderChip
                key={provider.id}
                isActive={provider.id === sheet.activeProviderId}
                onSelect={sheet.handleProviderPress}
                provider={provider}
              />
            ))}
          </ScrollView>

          <View
            style={[
              styles.searchContainer,
              isLandscape && styles.searchContainerLandscape,
            ]}
          >
            <View style={styles.searchRow}>
              <EmoteSearchFilter
                placeholder='Search emotes'
                onChange={sheet.handleSearchChange}
                rightOnPress={sheet.handleClearSearch}
                value={sheet.searchQuery}
              />
            </View>
          </View>
        </View>

        {sheet.showPlaceholder ? (
          <View style={styles.placeholderContent}>
            <ActivityIndicator size='large' color={theme.color.text.dark} />
          </View>
        ) : (
          <>
            <View style={styles.body}>
              {sheet.showEmpty ? (
                <View style={styles.emptyState}>
                  <Text
                    type='callout'
                    family='brand'
                    style={styles.emptyStateTitle}
                  >
                    No emotes found
                  </Text>
                  <Text
                    type='callout'
                    family='brand'
                    style={styles.emptyStateBody}
                  >
                    Try a shorter filter or switch providers.
                  </Text>
                </View>
              ) : (
                <LegendList
                  ref={emoteListRef}
                  data={sheet.listItems}
                  renderItem={sheet.renderItem}
                  keyExtractor={keyExtractor}
                  getItemType={getItemType}
                  estimatedItemSize={emoteRowSize}
                  getFixedItemSize={getFixedItemSize}
                  keyboardShouldPersistTaps='always'
                  recycleItems
                  onViewableItemsChanged={sheet.onViewableItemsChanged}
                  viewabilityConfig={sheet.viewabilityConfig}
                  onScroll={emoteSheetScrollActivity.poke}
                  contentContainerStyle={listContentStyle}
                  drawDistance={emoteRowSize * 3}
                  showsVerticalScrollIndicator
                  nestedScrollEnabled
                  indicatorStyle='white'
                  style={styles.list}
                />
              )}
            </View>

            {hasSetRail ? (
              <View
                style={[
                  styles.categoryBar,
                  { paddingBottom: theme.space8 + bottomInset },
                ]}
              >
                <LegendList
                  data={sheet.filteredSets}
                  horizontal
                  keyboardShouldPersistTaps='always'
                  estimatedItemSize={48}
                  keyExtractor={set => set.id}
                  nestedScrollEnabled
                  renderItem={renderSetRailItem}
                  extraData={setRailExtraData}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryBarContent}
                />
              </View>
            ) : null}
          </>
        )}
      </View>
    </ChatSheet>
  );
}
