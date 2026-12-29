import { type ComponentType, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import {
  LegendList,
  type LegendListRenderItemProps,
} from '@legendapp/list/react-native';

import { theme } from '@app/styles/themes';

import {
  suggestionRailEntering,
  suggestionRailExiting,
} from '../util/suggestionRailAnimations';
import type { SuggestionItemProps } from './SuggestionRail.types';

interface SuggestionListExtra<T> {
  Item: ComponentType<SuggestionItemProps<T>>;
  onSelect: (item: T) => void;
}

function renderSuggestionItem<T>({
  item,
  extraData,
}: LegendListRenderItemProps<T>) {
  const { Item, onSelect }: SuggestionListExtra<T> = extraData;

  return <Item item={item} onSelect={onSelect} />;
}

interface SuggestionRailProps<T> {
  estimatedItemSize: number;
  Item: ComponentType<SuggestionItemProps<T>>;
  items: T[];
  keyExtractor: (item: T) => string;
  onSelect: (item: T) => void;
}

export function SuggestionRail<T>({
  estimatedItemSize,
  Item,
  items,
  keyExtractor,
  onSelect,
}: SuggestionRailProps<T>) {
  const extraData = useMemo<SuggestionListExtra<T>>(
    () => ({ Item, onSelect }),
    [Item, onSelect],
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <Animated.View
      style={styles.rail}
      entering={suggestionRailEntering}
      exiting={suggestionRailExiting}
    >
      <LegendList
        data={items}
        horizontal
        estimatedItemSize={estimatedItemSize}
        keyExtractor={keyExtractor}
        keyboardShouldPersistTaps='handled'
        extraData={extraData}
        renderItem={renderSuggestionItem}
        showsHorizontalScrollIndicator={false}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rail: {
    alignSelf: 'flex-start',
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    bottom: '100%',
    marginBottom: theme.space8,
    maxWidth: '100%',
    overflow: 'hidden',
    position: 'absolute',
    zIndex: 2,
  },
});
