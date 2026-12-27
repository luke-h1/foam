import { hide, preventAutoHideAsync, setOptions } from 'expo-splash-screen';

import {
  hideLaunchSplash,
  holdLaunchSplash,
  isLaunchSplashVisible,
} from '../launchSplash';

describe('launchSplash', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    holdLaunchSplash();
  });

  test('holds the native splash until it is hidden', () => {
    expect(preventAutoHideAsync).toHaveBeenCalledTimes(1);

    expect(isLaunchSplashVisible()).toBe(true);

    hideLaunchSplash({ fade: true });

    expect(isLaunchSplashVisible()).toBe(false);

    expect(setOptions).toHaveBeenCalledWith({ fade: true, duration: 200 });
  });

  test('hides the native splash once', () => {
    hideLaunchSplash({ fade: true });
    hideLaunchSplash({ fade: true });

    expect(hide).toHaveBeenCalledTimes(1);
  });

  test('hides without a fade when asked', () => {
    hideLaunchSplash({ fade: false });

    expect(setOptions).toHaveBeenCalledWith({ fade: false, duration: 0 });
  });
});
