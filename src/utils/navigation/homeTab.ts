import { storage } from '@app/lib/storage';

const WAS_SIGNED_IN_KEY = 'V1_wasSignedIn';

export type HomeTab = '/tabs/following' | '/tabs/top';

export function getHomeTab(isLoggedIn: boolean): HomeTab {
  return isLoggedIn ? '/tabs/following' : '/tabs/top';
}

export function wasSignedIn(): boolean {
  return storage.getBoolean(WAS_SIGNED_IN_KEY) ?? false;
}

export function rememberSignedIn(isLoggedIn: boolean): void {
  storage.set(WAS_SIGNED_IN_KEY, isLoggedIn);
}
