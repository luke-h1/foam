import { memo, useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { Button } from '@app/components/button/Button';
import { Image } from '@app/components/image/Image';
import { theme } from '@app/styles/themes';
import type { SanitisedEmote } from '@app/types/emote';

import type { SuggestionItemProps } from './SuggestionRail.types';

export const EmoteSuggestionItem = memo(function EmoteSuggestionItem({
  item,
  onSelect,
}: SuggestionItemProps<SanitisedEmote>) {
  const handlePress = useCallback(() => {
    onSelect(item);
  }, [item, onSelect]);

  return (
    <Button label={item.name} onPress={handlePress} style={styles.item}>
      <Image
        contentFit='contain'
        source={item.url}
        cacheVariant='emote'
        style={styles.image}
        trackLoadContext='chat.emote-suggestions'
      />
    </Button>
  );
});

const styles = StyleSheet.create({
  image: {
    height: 32,
    width: 32,
  },
  item: {
    alignItems: 'center',
    height: theme.touchTarget,
    justifyContent: 'center',
    width: theme.touchTarget,
  },
});
