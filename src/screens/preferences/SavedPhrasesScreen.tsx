import {
  type SavedPhrase,
  updatePreferences,
  usePreference,
} from '@app/store/preference-store';

import { PreferenceListEditor } from './components/PreferenceListEditor';
import { createPreferenceItemId } from './util/preferenceList';
import type { PreferenceListCopy } from './util/preferenceListTypes';

const SAVED_PHRASES_COPY: PreferenceListCopy = {
  placeholder: 'Add a phrase',
  emptyIcon: 'text.bubble',
  emptyTitle: 'No saved phrases',
  duplicateMessage: 'Already saved',
  footer: 'Tap a phrase in chat to insert it.',
};

const trimPhrase = (text: string) => text.trim();

export function SavedPhrasesScreen() {
  const savedPhrases = usePreference('savedPhrases');

  return (
    <PreferenceListEditor<SavedPhrase>
      items={savedPhrases}
      getId={phrase => phrase.id}
      getText={phrase => phrase.text}
      normalise={trimPhrase}
      createItem={text => ({ id: createPreferenceItemId(text), text })}
      editItem={(phrase, text) => ({ ...phrase, text })}
      onItemsChange={items => updatePreferences({ savedPhrases: items })}
      inputKind='sentence'
      copy={SAVED_PHRASES_COPY}
    />
  );
}
