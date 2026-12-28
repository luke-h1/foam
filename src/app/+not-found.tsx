import { router, Stack } from 'expo-router';

import { EmptyState } from '@app/components/ui/empty-state/EmptyState';

export default function NotFound() {
  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <EmptyState
        button='Go home'
        buttonOnPress={() => router.replace('/')}
        heading='Page not found'
        iconName='questionmark.circle'
      />
    </>
  );
}
