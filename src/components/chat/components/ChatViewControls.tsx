import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@app/components/button/Button';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import { ChatSearchField } from './ChatSearchField';

interface ChatViewControlsProps {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onCloseSearch: () => void;
  searchActive: boolean;
  onSearchQueryChange: (query: string) => void;
  onToggleShowOnlyMentions: () => void;
  showOnlyMentions: boolean;
}

export const ChatViewControls = memo(
  ({
    hasActiveFilters,
    onClearFilters,
    onCloseSearch,
    searchActive,
    onSearchQueryChange,
    onToggleShowOnlyMentions,
    showOnlyMentions,
  }: ChatViewControlsProps) => {
    if (!hasActiveFilters) {
      return null;
    }

    return (
      <View style={styles.wrapper}>
        {searchActive ? (
          <ChatSearchField
            onClose={onCloseSearch}
            onQueryChange={onSearchQueryChange}
          />
        ) : null}

        <View style={styles.filterRow}>
          <Button
            accessibilityLabel='Mentions'
            accessibilityRole='button'
            accessibilityState={{ selected: showOnlyMentions }}
            style={[
              styles.filterChip,
              showOnlyMentions && styles.filterChipActive,
            ]}
            onPress={onToggleShowOnlyMentions}
          >
            <Text type='caption' weight='semibold'>
              Mentions
            </Text>
          </Button>

          <Button
            accessibilityLabel='Clear'
            accessibilityRole='button'
            style={styles.filterChip}
            onPress={onClearFilters}
          >
            <Text type='caption' weight='semibold'>
              Clear
            </Text>
          </Button>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  filterChip: {
    backgroundColor: theme.color.fill,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space8,
  },
  filterChipActive: {
    backgroundColor: theme.color.accentSurface,
  },
  filterRow: {
    flexDirection: 'row',
    gap: theme.space8,
  },
  wrapper: {
    gap: theme.space12,
    paddingHorizontal: theme.space12,
    paddingTop: theme.space12,
  },
});
