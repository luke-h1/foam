import { Button } from '@app/components/button/Button';
import type { SlashCommandDefinition } from '@app/components/chat/util/slash-command-definitions/types';
import { Text } from '@app/components/ui/text/Text';

import { suggestionItemStyle } from './SuggestionRail.styles';
import type { SuggestionItemProps } from './SuggestionRail.types';

export function CommandSuggestionItem({
  item,
  onSelect,
}: SuggestionItemProps<SlashCommandDefinition>) {
  return (
    <Button
      accessibilityHint={item.description}
      onPress={() => onSelect(item)}
      style={suggestionItemStyle}
    >
      <Text type='subhead'>/{item.name}</Text>
    </Button>
  );
}
