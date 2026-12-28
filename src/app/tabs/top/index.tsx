import { DeferUntilFocused } from '@app/components/defer-until-focused/DeferUntilFocused';
import { useAuthContext } from '@app/context/AuthContext';
import { TopSegmentedControl } from '@app/screens/top/components/TopSegmentedControl';
import { TopStreamsSkeleton } from '@app/screens/top/components/TopStreamsSkeleton';
import { TopScreen } from '@app/screens/top/TopScreen';

export default function TopRoute() {
  const { authState } = useAuthContext();

  return (
    <DeferUntilFocused
      fallback={
        authState?.isLoggedIn ? null : (
          <TopStreamsSkeleton
            header={<TopSegmentedControl index={0} onIndexChange={() => {}} />}
          />
        )
      }
    >
      <TopScreen />
    </DeferUntilFocused>
  );
}
