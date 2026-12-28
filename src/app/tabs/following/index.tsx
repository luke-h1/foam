import { router } from 'expo-router';

import { DeferUntilFocused } from '@app/components/defer-until-focused/DeferUntilFocused';
import { LiveStreamListSkeleton } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { StreamListLayoutMenu } from '@app/components/stream-list-layout-toggle/StreamListLayoutMenu';
import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { useAuthContext } from '@app/context/AuthContext';
import FollowingScreen from '@app/screens/following/FollowingScreen';
import { usePreference } from '@app/store/preference-store';

function FollowingRouteContent() {
  const { authState, ready } = useAuthContext();
  const streamListLayout = usePreference('streamListLayout');

  if (ready && !authState) {
    return (
      <EmptyState
        iconName='exclamationmark.triangle'
        heading="Couldn't check your account"
        button='Browse'
        buttonOnPress={() => router.replace('/tabs/top')}
      />
    );
  }

  return (
    <DeferUntilFocused
      fallback={<LiveStreamListSkeleton layout={streamListLayout} />}
    >
      <FollowingScreen />
    </DeferUntilFocused>
  );
}

export default function FollowingRoute() {
  return (
    <>
      <FollowingRouteContent />
      <StreamListLayoutMenu preference='streamListLayout' />
    </>
  );
}
