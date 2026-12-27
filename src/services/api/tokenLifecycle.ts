import type { TokenResponse } from 'expo-auth-session';

import { twitchService } from '@app/services/twitch-service';
import type { ParsedTwitchAuthToken } from '@app/utils/authentication/twitchAuth';
import { logger } from '@app/utils/logger';

const TOKEN_EXPIRATION_BUFFER = 60;

const USER_TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000;

export interface TwitchToken extends ParsedTwitchAuthToken {
  expiresAt?: number;
}

export const isTokenExpired = (token: TwitchToken): boolean => {
  const { expiresAt } = token;

  if (!expiresAt) {
    logger.auth.warn(
      'Token missing expiresAt timestamp, cannot verify expiration',
    );
    return false;
  }

  const now = Date.now();
  const bufferTime = TOKEN_EXPIRATION_BUFFER * 1000;

  return now >= expiresAt - bufferTime;
};

export const addExpirationTimestamp = (
  token: Omit<TwitchToken, 'expiresAt'>,
): TwitchToken => {
  const now = Date.now();
  return {
    ...token,
    expiresAt: now + token.expiresIn * 1000,
  };
};

const isTwitchToken = (
  token: TokenResponse | TwitchToken,
): token is TwitchToken => 'expiresAt' in token;

export const shouldProactivelyRefreshUserToken = (
  token: TwitchToken,
  now = Date.now(),
): boolean => {
  if (!token.refreshToken || !token.expiresAt) {
    return false;
  }

  return now >= token.expiresAt - USER_TOKEN_REFRESH_BUFFER_MS;
};

export const normaliseTwitchToken = (
  token: TokenResponse | TwitchToken,
): TwitchToken | null => {
  if (isTwitchToken(token)) {
    return token;
  }

  if (token.expiresIn === undefined) {
    logger.auth.warn('Token missing expiresIn, cannot proceed with auth');
    return null;
  }

  return addExpirationTimestamp({
    accessToken: token.accessToken,
    expiresIn: token.expiresIn,
    tokenType: token.tokenType,
    refreshToken: token.refreshToken,
  });
};

export const getFallbackAnonToken = (): TwitchToken => ({
  accessToken: '',
  expiresIn: 3600,
  tokenType: 'bearer',
  expiresAt: Date.now() + 60 * 60 * 1000,
});

export async function refreshStoredUserToken(
  token: TwitchToken,
  reason: string,
): Promise<TwitchToken | null> {
  if (!token.refreshToken) {
    logger.auth.info('User token cannot be refreshed without refresh token', {
      reason,
    });
    return null;
  }

  try {
    const refreshed = await twitchService.getRefreshToken(token.refreshToken);

    const refreshedToken = addExpirationTimestamp({
      accessToken: refreshed.access_token,
      expiresIn: refreshed.expires_in,
      tokenType: refreshed.token_type,
      refreshToken: refreshed.refresh_token || token.refreshToken,
    });

    logger.auth.info('Refreshed stored user token', {
      reason,
      expiresIn: refreshedToken.expiresIn,
    });

    return refreshedToken;
  } catch (error) {
    logger.auth.warn('Failed to refresh stored user token', {
      reason,
      error,
    });
    return null;
  }
}
