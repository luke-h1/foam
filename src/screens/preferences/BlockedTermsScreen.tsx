import { updatePreferences, usePreference } from '@app/store/preference-store';
import { normaliseChatText } from '@app/utils/chat/normaliseChatText';

import { PreferenceListEditor } from './components/PreferenceListEditor';
import type { PreferenceListCopy } from './util/preferenceListTypes';

const BLOCKED_TERMS_COPY: PreferenceListCopy = {
  placeholder: 'Add a term',
  emptyIcon: 'nosign',
  emptyTitle: 'No blocked terms',
  duplicateMessage: 'Already blocked',
  footer: 'Chat hides messages that contain these terms.',
};

const identity = (term: string) => term;

export function BlockedTermsScreen() {
  const blockedTerms = usePreference('blockedTerms');

  return (
    <PreferenceListEditor
      items={blockedTerms}
      getId={identity}
      getText={identity}
      normalise={normaliseChatText}
      createItem={identity}
      onItemsChange={items => updatePreferences({ blockedTerms: items })}
      inputKind='term'
      copy={BLOCKED_TERMS_COPY}
    />
  );
}
