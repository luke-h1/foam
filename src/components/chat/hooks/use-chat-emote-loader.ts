import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useSelector } from '@legendapp/state/react';

import { prefetchInitialEmotePickerImages } from '@app/components/chat/components/emote-sheet/util/prefetchEmotePickerImages';
import { useAuthContext } from '@app/context/AuthContext';
import { useSyncRef } from '@app/hooks/use-sync-ref';
import { ensureChannelCacheHydrated } from '@app/store/chat/actions/channel-cache-hydration';
import {
  abortCurrentLoad,
  getCurrentEmoteData,
  loadChannelResources,
  startChannelLoadAbort,
} from '@app/store/chat/actions/channel-load';
import { getUserPersonalEmotes } from '@app/store/chat/actions/personal-emotes';
import { getSevenTvEmoteSetId } from '@app/store/chat/actions/seven-tv-channel-lifecycle';
import { chatStore$ } from '@app/store/chat/observables/chat-store';
import { getPreferences } from '@app/store/preference-store';
import {
  preloadChannelEmotes,
  preloadGlobalEmotes,
} from '@app/utils/image/preloadEmotes';
import { logger } from '@app/utils/logger';
import { runWhenIdle } from '@app/utils/runWhenIdle';

export type EmoteLoadingStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'error'
  | 'cancelled';

interface UseChatEmoteLoaderResult {
  status: EmoteLoadingStatus;
  sevenTvEmoteSetId: string | undefined;
  refetch: () => Promise<void>;
  cancel: () => void;
}

export const useChatEmoteLoader = ({
  channelId,
}: {
  channelId: string;
}): UseChatEmoteLoaderResult => {
  const { user } = useAuthContext();
  const [status, setStatus] = useState<EmoteLoadingStatus>('idle');
  const isMountedRef = useRef(true);
  const currentChannelRef = useRef<string | null>(null);
  const lastChannelIdRef = useRef(channelId);

  useLayoutEffect(() => {
    if (lastChannelIdRef.current !== channelId) {
      lastChannelIdRef.current = channelId;
      setStatus('idle');
    }
  }, [channelId]);

  const cancel = useCallback(() => {
    abortCurrentLoad();

    if (isMountedRef.current) {
      setStatus('cancelled');
    }

    logger.chat.info('🚫 Emote load cancelled via hook');
  }, []);

  const loadEmotes = useCallback(
    async (forceRefresh = false) => {
      if (!channelId || !isMountedRef.current) {
        return;
      }

      const { signal } = startChannelLoadAbort();

      logger.chat.info('📦 Starting emote load', {
        channelId,
        forceRefresh,
      });

      setStatus('loading');

      try {
        const success = await loadChannelResources({
          channelId,
          forceRefresh,
          signal,
          twitchUserId: user?.id,
        });

        if (signal.aborted && isMountedRef.current) {
          logger.chat.info('🚫 Emote load was aborted');
          setStatus('cancelled');
          return;
        }

        if (signal.aborted) {
          logger.chat.info('🚫 Emote load was aborted');
          return;
        }

        if (!isMountedRef.current) {
          return;
        }

        if (!success) {
          setStatus('error');
          logger.chat.warn('❌ Emote load failed', { channelId });
          return;
        }

        setStatus('success');
        currentChannelRef.current = channelId;
        logger.chat.info('✅ Emote load completed', { channelId });

        const emoteData = getCurrentEmoteData(channelId);

        if (!emoteData) {
          return;
        }

        runWhenIdle(() => {
          if (
            signal.aborted ||
            !isMountedRef.current ||
            currentChannelRef.current !== channelId
          ) {
            return;
          }

          const { disableEmoteAnimations, show7TvEmotes } = getPreferences();
          const preloadOptions = { disableAnimations: disableEmoteAnimations };

          if (user?.id) {
            void prefetchInitialEmotePickerImages(
              {
                ...emoteData,
                sevenTvPersonalEmotes: show7TvEmotes
                  ? getUserPersonalEmotes(user.id, channelId)
                  : undefined,
                twitchSubscriberChannelProfiles:
                  chatStore$.persisted.channelCaches[
                    channelId
                  ]?.twitchSubscriberChannelProfiles.peek(),
              },
              signal,
            );
          }

          void Promise.all([
            preloadGlobalEmotes(emoteData, preloadOptions),
            preloadChannelEmotes(emoteData, preloadOptions),
          ]).then(() => {
            logger.chat.debug('🖼️ Emote preload completed');
          });
        });
      } catch (error) {
        if (signal.aborted && isMountedRef.current) {
          setStatus('cancelled');
          return;
        }

        if (signal.aborted) {
          return;
        }

        if (isMountedRef.current) {
          setStatus('error');
          logger.chat.error('❌ Emote load error', {
            channelId,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    },
    [channelId, user],
  );

  const refetch = useCallback(async () => {
    await loadEmotes(true);
  }, [loadEmotes]);

  const loadEmotesRef = useSyncRef(loadEmotes);

  const cosmeticsCacheVersion = useSelector(() =>
    chatStore$.cosmeticsCacheVersion.get(),
  );

  const lastCosmeticsCacheVersionRef = useRef(cosmeticsCacheVersion);

  useEffect(() => {
    isMountedRef.current = true;

    const cacheCleared =
      lastCosmeticsCacheVersionRef.current !== cosmeticsCacheVersion;

    lastCosmeticsCacheVersionRef.current = cosmeticsCacheVersion;

    const isActive = Boolean(channelId);

    if (isActive) {
      ensureChannelCacheHydrated(channelId);
    }

    const hasChannelCache =
      isActive &&
      Boolean(chatStore$.persisted.channelCaches[channelId]?.peek());

    const shouldForceRefresh =
      isActive &&
      (cacheCleared ||
        (currentChannelRef.current === channelId && !hasChannelCache));

    const isNewChannel =
      shouldForceRefresh || currentChannelRef.current !== channelId;

    currentChannelRef.current = shouldForceRefresh
      ? null
      : currentChannelRef.current;

    if (isActive && isNewChannel) {
      void loadEmotesRef.current(shouldForceRefresh);
    }

    return () => {
      isMountedRef.current = false;
      abortCurrentLoad();
    };
  }, [channelId, cosmeticsCacheVersion, loadEmotesRef]);

  const sevenTvEmoteSetId = getSevenTvEmoteSetId(channelId) ?? undefined;

  return {
    status,
    sevenTvEmoteSetId,
    refetch,
    cancel,
  };
};
