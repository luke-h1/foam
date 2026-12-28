import { hide, preventAutoHideAsync, setOptions } from 'expo-splash-screen';

import {
  hideLaunchSplash,
  holdLaunchSplash,
  isLaunchSplashVisible,
  subscribeToLaunchSplash,
} from '../launchSplash';

describe('launchSplash', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    holdLaunchSplash();
  });

  afterEach(() => {
    hideLaunchSplash({ fade: false });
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

    expect(hide).toHaveBeenCalledTimes(1);
  });

  test('does nothing when the splash is already hidden', () => {
    hideLaunchSplash({ fade: true });
    jest.clearAllMocks();

    hideLaunchSplash({ fade: false });

    expect(setOptions).not.toHaveBeenCalled();

    expect(hide).not.toHaveBeenCalled();
  });

  test('stops showing the splash when the native hold fails', async () => {
    jest.mocked(preventAutoHideAsync).mockRejectedValueOnce(new Error('no'));

    holdLaunchSplash();
    await Promise.resolve();
    await Promise.resolve();

    expect(isLaunchSplashVisible()).toBe(false);
  });

  test('tells a subscriber when the splash hides', () => {
    const listener = jest.fn();
    subscribeToLaunchSplash(listener);

    hideLaunchSplash({ fade: true });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('stops telling a subscriber after it unsubscribes', () => {
    const listener = jest.fn();
    subscribeToLaunchSplash(listener)();

    hideLaunchSplash({ fade: true });

    expect(listener).not.toHaveBeenCalled();
  });
});
