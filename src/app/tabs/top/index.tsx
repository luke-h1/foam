import { DeferUntilFocused } from '@app/components/defer-until-focused/DeferUntilFocused';
import { LiveStreamListSkeleton } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { useAuthContext } from '@app/context/AuthContext';
import { TopSegmentedControl } from '@app/screens/top/components/TopSegmentedControl';
import { TopScreen } from '@app/screens/top/TopScreen';
import { usePreference } from '@app/store/preference-store';

export default function TopRoute() {
  const { authState } = useAuthContext();
  const browseListLayout = usePreference('browseListLayout');

  return (
    <DeferUntilFocused
      fallback={
        authState?.isLoggedIn ? null : (
          <LiveStreamListSkeleton
            layout={browseListLayout}
            header={<TopSegmentedControl index={0} onIndexChange={() => {}} />}
          />
        )
      }
    >
      <TopScreen />
    </DeferUntilFocused>
  );
}
