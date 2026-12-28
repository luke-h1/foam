import { act, render } from '@testing-library/react-native';
import { Redirect } from 'expo-router';
import { preventAutoHideAsync } from 'expo-splash-screen';

import IndexRoute from '@app/app/index';
import {
  type AuthContextState,
  AuthContextTestProvider,
} from '@app/context/AuthContext';
import { hideLaunchSplash, holdLaunchSplash } from '@app/lib/launchSplash';
import { storage } from '@app/lib/storage';
import { rememberSignedIn } from '@app/utils/navigation/homeTab';

const mockedRedirect = jest.mocked(Redirect);

function renderPendingIndex() {
  // SAFETY: IndexRoute reads only `ready` and `authState`.
  const value = { ready: false, authState: undefined } as AuthContextState;

  return render(
    <AuthContextTestProvider {...value}>
      <IndexRoute />
    </AuthContextTestProvider>,
  );
}

describe('IndexRoute while auth is pending', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockedRedirect.mockClear();
    storage.set('V1_hasSeenOnboarding', true);
    rememberSignedIn(true);
    holdLaunchSplash();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('waits 2 seconds behind the splash, then opens the last used home tab', () => {
    renderPendingIndex();

    act(() => jest.advanceTimersByTime(1999));

    expect(mockedRedirect).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(1));

    expect(mockedRedirect.mock.calls[0]?.[0]).toEqual({
      href: '/tabs/following',
    });
  });

  test('opens Top when the last session was signed out', () => {
    rememberSignedIn(false);
    renderPendingIndex();

    act(() => jest.advanceTimersByTime(2000));

    expect(mockedRedirect.mock.calls[0]?.[0]).toEqual({ href: '/tabs/top' });
  });

  test('does not wait when the splash cannot be held', async () => {
    jest.mocked(preventAutoHideAsync).mockRejectedValueOnce(new Error('no'));
    holdLaunchSplash();
    renderPendingIndex();

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockedRedirect.mock.calls[0]?.[0]).toEqual({
      href: '/tabs/following',
    });
  });

  test('does not wait when the splash is already gone', () => {
    hideLaunchSplash({ fade: false });
    renderPendingIndex();

    expect(mockedRedirect.mock.calls[0]?.[0]).toEqual({
      href: '/tabs/following',
    });
  });
});
