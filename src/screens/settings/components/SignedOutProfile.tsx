import { router } from 'expo-router';

import { EmptyState } from '@app/components/ui/empty-state/EmptyState';

export function SignedOutProfile() {
  return (
    <EmptyState
      button='Sign in'
      buttonOnPress={() => router.push('/auth-sheet')}
      heading='Not signed in'
      iconName='person'
    />
  );
}
