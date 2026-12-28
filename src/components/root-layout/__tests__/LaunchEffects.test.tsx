import { act, render } from '@testing-library/react-native';
import { router, usePathname } from 'expo-router';
import { hide } from 'expo-splash-screen';

import {
  type AuthContextState,
  AuthContextTestProvider,
} from '@app/context/AuthContext';
import { hideLaunchSplash, holdLaunchSplash } from '@app/lib/launchSplash';
import {
  rememberSignedIn,
  setGuessedHomeTab,
  wasSignedIn,
} from '@app/utils/navigation/homeTab';

import { LaunchEffects } from '../LaunchEffects';

const mockedRouter = jest.mocked(router);
const mockedUsePathname = jest.mocked(usePathname);

interface LaunchState {
  pathname: string;
  ready: boolean;
  isLoggedIn?: boolean;
}

function launchTree({ pathname, ready, isLoggedIn = false }: LaunchState) {
  mockedUsePathname.mockReturnValue(pathname);

  // SAFETY: LaunchEffects reads only `ready` and `authState`.
  const value = {
    ready,
    authState: ready
      ? {
          isLoggedIn,
          isAnonAuth: !isLoggedIn,
          token: {
            accessToken: 'token',
            expiresIn: 3600,
            tokenType: 'bearer',
            expiresAt: 4_102_444_800_000,
          },
        }
      : undefined,
  } as AuthContextState;

  return (
    <AuthContextTestProvider {...value}>
      <LaunchEffects />
    </AuthContextTestProvider>
  );
}

describe('LaunchEffects', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    hideLaunchSplash({ fade: false });
    jest.clearAllMocks();
    holdLaunchSplash();
    rememberSignedIn(false);
    setGuessedHomeTab('/tabs/top');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('keeps the splash on the index route and hides it at the destination', () => {
    const view = render(launchTree({ pathname: '/', ready: false }));

    act(() => jest.advanceTimersByTime(1000));

    expect(hide).not.toHaveBeenCalled();

    view.rerender(launchTree({ pathname: '/onboarding', ready: false }));
    act(() => jest.advanceTimersByTime(1000));

    expect(hide).toHaveBeenCalledTimes(1);
  });

  test('moves to Top when a remembered session turns out to be signed out', () => {
    rememberSignedIn(true);
    setGuessedHomeTab('/tabs/following');

    const view = render(
      launchTree({ pathname: '/tabs/following', ready: false }),
    );
    view.rerender(launchTree({ pathname: '/tabs/following', ready: true }));

    expect(mockedRouter.replace).toHaveBeenCalledWith('/tabs/top');

    expect(wasSignedIn()).toBe(false);
  });

  test('corrects the tab when auth resolves before the guessed tab opens', () => {
    const view = render(
      launchTree({ pathname: '/', ready: true, isLoggedIn: true }),
    );
    expect(mockedRouter.replace).not.toHaveBeenCalled();

    view.rerender(
      launchTree({ pathname: '/tabs/top', ready: true, isLoggedIn: true }),
    );
    expect(mockedRouter.replace).toHaveBeenCalledWith('/tabs/following');
  });

  test('leaves a user who already moved to another screen', () => {
    const view = render(launchTree({ pathname: '/tabs/top', ready: false }));

    view.rerender(launchTree({ pathname: '/tabs/search', ready: false }));
    view.rerender(launchTree({ pathname: '/tabs/top', ready: false }));
    view.rerender(
      launchTree({ pathname: '/tabs/top', ready: true, isLoggedIn: true }),
    );

    expect(mockedRouter.replace).not.toHaveBeenCalled();

    expect(wasSignedIn()).toBe(true);
  });

  test('leaves a tab that the user opened with a link', () => {
    setGuessedHomeTab(undefined);

    const view = render(launchTree({ pathname: '/tabs/top', ready: false }));
    view.rerender(
      launchTree({ pathname: '/tabs/top', ready: true, isLoggedIn: true }),
    );

    expect(mockedRouter.replace).not.toHaveBeenCalled();
  });
});
