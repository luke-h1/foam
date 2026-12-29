/* oxlint-disable local/no-hardcoded-color -- the user picks one of these colours */
import { useState } from 'react';

import { updatePreferences, usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import type { CustomHighlight } from '@app/types/chat/customHighlight';
import { normaliseChatText } from '@app/utils/chat/normaliseChatText';

import { PreferenceListEditor } from './components/PreferenceListEditor';
import { createPreferenceItemId } from './util/preferenceList';
import type { PreferenceListCopy } from './util/preferenceListTypes';

const HIGHLIGHT_COLORS = [
  { name: 'Blue', value: theme.color.accent },
  { name: 'Sky', value: '#38BDF8' },
  { name: 'Violet', value: '#A78BFA' },
  { name: 'Yellow', value: '#FBBF24' },
  { name: 'Orange', value: '#FB923C' },
  { name: 'Red', value: theme.color.red },
] as const;

const HIGHLIGHTS_COPY: PreferenceListCopy = {
  placeholder: 'Add a phrase',
  emptyIcon: 'highlighter',
  emptyTitle: 'No highlighted phrases',
  duplicateMessage: 'Already highlighted',
  footer: 'Chat tints messages that contain these phrases.',
};

export function ChatHighlightsScreen() {
  const customHighlights = usePreference('customHighlights');

  const [selectedColor, setSelectedColor] = useState<string>(
    HIGHLIGHT_COLORS[0].value,
  );

  return (
    <PreferenceListEditor<CustomHighlight>
      items={customHighlights}
      getId={highlight => highlight.id}
      getText={highlight => highlight.phrase}
      getColor={highlight => highlight.color}
      normalise={normaliseChatText}
      createItem={phrase => ({
        id: createPreferenceItemId(phrase),
        phrase,
        color: selectedColor,
      })}
      onItemsChange={items => updatePreferences({ customHighlights: items })}
      inputKind='term'
      copy={HIGHLIGHTS_COPY}
      colorPicker={{
        colors: HIGHLIGHT_COLORS,
        selected: selectedColor,
        onSelect: setSelectedColor,
      }}
    />
  );
}
