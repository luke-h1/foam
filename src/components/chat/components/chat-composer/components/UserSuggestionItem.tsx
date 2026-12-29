import { StyleSheet, View } from 'react-native';

import { Button } from '@app/components/button/Button';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';
import type { ChatUser } from '@app/types/chat/chatMessage';

import { suggestionItemStyle } from './SuggestionRail.styles';
import type { SuggestionItemProps } from './SuggestionRail.types';

export function UserSuggestionItem({
  item,
  onSelect,
}: SuggestionItemProps<ChatUser>) {
  return (
    <Button style={suggestionItemStyle} onPress={() => onSelect(item)}>
      <View
        style={[
          styles.color,
          { backgroundColor: item.color || theme.color.textSecondary },
        ]}
      />
      <Text type='subhead'>{item.name}</Text>
    </Button>
  );
}

const styles = StyleSheet.create({
  color: {
    borderRadius: theme.radius.full,
    height: 8,
    width: 8,
  },
});
