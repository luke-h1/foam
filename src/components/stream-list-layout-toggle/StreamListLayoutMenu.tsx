import { useCallback } from 'react';

import { Stack } from 'expo-router';

import { StreamListLayoutToggle } from '@app/components/stream-list-layout-toggle/StreamListLayoutToggle';
import {
  type StreamListLayoutKey,
  updatePreferences,
  usePreference,
} from '@app/store/preference-store';

import type { StreamListLayoutMenuProps } from './StreamListLayoutMenu.types';

function HeaderLayoutToggle({
  preference,
}: {
  preference: StreamListLayoutKey;
}) {
  const layout = usePreference(preference);

  return (
    <StreamListLayoutToggle
      value={layout}
      onChange={next => updatePreferences({ [preference]: next })}
    />
  );
}

export function StreamListLayoutMenu({
  preference,
  hidden = false,
}: StreamListLayoutMenuProps) {
  const headerRight = useCallback(
    () => <HeaderLayoutToggle preference={preference} />,
    [preference],
  );

  return <Stack.Screen options={hidden ? {} : { headerRight }} />;
}
