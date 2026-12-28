import { useCallback } from 'react';
import { Alert, StyleSheet } from 'react-native';

import {
  Button,
  Host,
  HStack,
  Image,
  List,
  Section,
  Spacer,
  Text,
} from '@expo/ui/swift-ui';
import {
  buttonStyle,
  font,
  foregroundStyle,
  listRowBackground,
  listStyle,
  scrollContentBackground,
  scrollDisabled,
} from '@expo/ui/swift-ui/modifiers';

import { theme } from '@app/styles/themes';

import type { SearchHistoryProps } from './SearchHistory.types';

const MAX_VISIBLE = 8;

export function SearchHistory({
  history,
  onClearAll,
  onClearItem,
  onSelectItem,
}: SearchHistoryProps) {
  const handleClearAll = useCallback(() => {
    Alert.alert('Clear recent searches?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: onClearAll },
    ]);
  }, [onClearAll]);

  const handleDelete = useCallback(
    (indices: number[]) => {
      for (const index of indices) {
        const query = history[index];
        if (query) {
          onClearItem(query);
        }
      }
    },
    [history, onClearItem],
  );

  if (history.length === 0) {
    return null;
  }

  return (
    <Host style={styles.host} colorScheme='dark' testID='search-history'>
      <List
        modifiers={[
          listStyle('plain'),
          scrollDisabled(true),
          scrollContentBackground('hidden'),
        ]}
      >
        <Section
          header={
            <HStack>
              <Text
                modifiers={[
                  font({ textStyle: 'footnote', weight: 'semibold' }),
                  foregroundStyle(theme.color.textSecondary),
                ]}
              >
                Recent
              </Text>
              <Spacer />
              <Button onPress={handleClearAll}>
                <Text
                  modifiers={[
                    font({ textStyle: 'footnote' }),
                    foregroundStyle(theme.color.red),
                  ]}
                >
                  Clear
                </Text>
              </Button>
            </HStack>
          }
        >
          <List.ForEach onDelete={handleDelete}>
            {history.slice(0, MAX_VISIBLE).map(query => (
              <Button
                key={query}
                testID={`search-history-item-${query}`}
                onPress={() => onSelectItem(query)}
                modifiers={[
                  buttonStyle('plain'),
                  listRowBackground(theme.color.background),
                ]}
              >
                <HStack spacing={theme.space12}>
                  <Image
                    systemName='clock'
                    size={16}
                    color={theme.color.textSecondary}
                  />
                  <Text modifiers={[foregroundStyle(theme.color.text)]}>
                    {query}
                  </Text>
                  <Spacer />
                  <Image
                    systemName='arrow.up.left'
                    size={13}
                    color={theme.color.textSecondary}
                  />
                </HStack>
              </Button>
            ))}
          </List.ForEach>
        </Section>
      </List>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
});
