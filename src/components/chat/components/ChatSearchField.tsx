import { memo, useState } from 'react';

import { SearchField } from '@app/components/ui/search-field/SearchField';
import { useDebouncedCallback } from '@app/hooks/use-debounced-callback';

interface ChatSearchFieldProps {
  onClose: () => void;
  onQueryChange: (query: string) => void;
}

export const ChatSearchField = memo(
  ({ onClose, onQueryChange }: ChatSearchFieldProps) => {
    const [draftQuery, setDraftQuery] = useState('');

    const [pushQuery] = useDebouncedCallback((value: string) => {
      onQueryChange(value);
    }, 150);

    return (
      <SearchField
        clearLabel='Close search'
        placeholder='Search messages'
        showClear
        value={draftQuery}
        onChangeText={value => {
          setDraftQuery(value);
          void pushQuery(value);
        }}
        onClear={onClose}
      />
    );
  },
);
