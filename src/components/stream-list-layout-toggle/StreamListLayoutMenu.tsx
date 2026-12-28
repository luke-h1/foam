import { useCallback } from 'react';

import { Stack } from 'expo-router';

import type { StreamListLayoutMenuProps } from './StreamListLayoutMenu.types';
import { StreamListLayoutToggle } from './StreamListLayoutToggle';

export function StreamListLayoutMenu({
  preference,
  hidden = false,
}: StreamListLayoutMenuProps) {
  const headerRight = useCallback(
    () => <StreamListLayoutToggle preference={preference} />,
    [preference],
  );

  return <Stack.Screen options={hidden ? {} : { headerRight }} />;
}
