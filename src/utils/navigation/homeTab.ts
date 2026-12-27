import { storage } from '@app/lib/storage';

const WAS_SIGNED_IN_KEY = 'V1_wasSignedIn';

export type HomeTab = '/tabs/following' | '/tabs/top';

export function getHomeTab(isLoggedIn: boolean | undefined): HomeTab {
  return isLoggedIn ? '/tabs/following' : '/tabs/top';
}

/**
 * Undefined until auth has resolved once on this install.
 */
export function wasSignedIn(): boolean | undefined {
  return storage.getBoolean(WAS_SIGNED_IN_KEY);
}

export function rememberSignedIn(isLoggedIn: boolean): void {
  storage.set(WAS_SIGNED_IN_KEY, isLoggedIn);
}

let guessedHomeTab: HomeTab | undefined;

export function getGuessedHomeTab(): HomeTab | undefined {
  return guessedHomeTab;
}

export function setGuessedHomeTab(tab: HomeTab | undefined): void {
  guessedHomeTab = tab;
}
