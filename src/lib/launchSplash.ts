import { hide, preventAutoHideAsync, setOptions } from 'expo-splash-screen';

import { logger } from '@app/utils/logger';

const FADE_DURATION_MS = 200;

let isVisible = false;
const listeners = new Set<() => void>();

function setIsVisible(next: boolean): void {
  isVisible = next;
  listeners.forEach(listener => listener());
}

export function holdLaunchSplash(): void {
  setIsVisible(true);

  void preventAutoHideAsync().catch((error: unknown) => {
    logger.main.warn('Failed to hold the launch splash', { error });
    setIsVisible(false);
  });
}

export function isLaunchSplashVisible(): boolean {
  return isVisible;
}

export function subscribeToLaunchSplash(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hideLaunchSplash({ fade }: { fade: boolean }): void {
  if (!isVisible) {
    return;
  }

  setIsVisible(false);
  setOptions({ fade, duration: fade ? FADE_DURATION_MS : 0 });
  hide();
}
