import { hide, preventAutoHideAsync, setOptions } from 'expo-splash-screen';

import { logger } from '@app/utils/logger';

const FADE_DURATION_MS = 200;

let isVisible = false;

export function holdLaunchSplash(): void {
  isVisible = true;

  void preventAutoHideAsync().catch((error: unknown) => {
    logger.main.warn('Failed to hold the launch splash', { error });
  });
}

export function isLaunchSplashVisible(): boolean {
  return isVisible;
}

export function hideLaunchSplash({ fade }: { fade: boolean }): void {
  if (!isVisible) {
    return;
  }

  isVisible = false;
  setOptions({ fade, duration: fade ? FADE_DURATION_MS : 0 });
  hide();
}
