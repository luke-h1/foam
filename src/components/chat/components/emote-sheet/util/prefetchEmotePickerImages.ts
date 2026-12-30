import { observe } from '@legendapp/state';

import {
  needsEmotePrefetch,
  prefetchEmoteBatch,
} from '@app/lib/expo-image/prefetchEmoteBatch';
import { getCurrentEmoteData } from '@app/store/chat/actions/channel-load';
import { getChannelPersonalEmotes } from '@app/store/chat/actions/personal-emotes';
import { chatStore$ } from '@app/store/chat/observables/chat-store';
import { getPreferences } from '@app/store/preference-store';
import type { SanitisedEmote } from '@app/types/emote';
import { chunk } from '@app/utils/collection/chunk';
import { runWhenIdle } from '@app/utils/runWhenIdle';

import {
  buildEmoteMenuProviders,
  type EmoteMenuProvider,
} from './emoteMenuData';
import { getEmotePickerDisplayUrl } from './emotePickerDisplayUrl';

const BATCH_SIZE = 4;

export async function prefetchEmotePickerImages(
  emotes: SanitisedEmote[],
  signal?: AbortSignal,
): Promise<void> {
  if (emotes.length === 0 || signal?.aborted) {
    return;
  }

  const urls: string[] = [];
  const seen = new Set<string>();
  const { disableEmoteAnimations } = getPreferences();

  for (const emote of emotes) {
    const url = getEmotePickerDisplayUrl(emote, disableEmoteAnimations);

    if (
      !url ||
      url.startsWith('data:') ||
      url.startsWith('file://') ||
      seen.has(url) ||
      !needsEmotePrefetch(url)
    ) {
      continue;
    }

    seen.add(url);
    urls.push(url);
  }

  for (const batch of chunk(urls, BATCH_SIZE)) {
    if (signal?.aborted) {
      return;
    }

    try {
      // oxlint-disable-next-line react-doctor/async-await-in-loop -- batches are intentionally sequential to avoid a network flood
      await prefetchEmoteBatch(batch);
    } catch {
      // retry on a later warmup pass
    }
  }
}

export function takeProviderEmotes(
  provider: EmoteMenuProvider,
  limit: number,
): SanitisedEmote[] {
  const emotes: SanitisedEmote[] = [];

  for (const set of provider.sets) {
    for (const item of set.emotes) {
      if (emotes.length >= limit) {
        return emotes;
      }

      if (item instanceof Object) {
        emotes.push(item);
      }
    }
  }

  return emotes;
}

export function watchEmotePickerImages(
  channelId: string,
  userId: string,
  signal: AbortSignal,
): void {
  let idle: ReturnType<typeof runWhenIdle> | undefined;

  const dispose = observe(
    () => {
      chatStore$.personalEmotesVersion.get();

      return {
        personal: getChannelPersonalEmotes(channelId)[userId],
        profiles:
          chatStore$.persisted.channelCaches[
            channelId
          ]?.twitchSubscriberChannelProfiles.get(),
      };
    },
    ({ value, previous }) => {
      if (!value) {
        return;
      }

      if (
        previous &&
        previous.personal === value.personal &&
        previous.profiles === value.profiles
      ) {
        return;
      }

      idle?.cancel();

      idle = runWhenIdle(() => {
        if (
          signal.aborted ||
          chatStore$.currentChannelId.peek() !== channelId
        ) {
          return;
        }

        const [first] = buildEmoteMenuProviders({
          ...getCurrentEmoteData(channelId),
          sevenTvPersonalEmotes: getPreferences().show7TvEmotes
            ? value.personal
            : undefined,
          twitchSubscriberChannelProfiles: value.profiles,
        });

        if (first) {
          // Four rows at the widest grid.
          void prefetchEmotePickerImages(takeProviderEmotes(first, 32), signal);
        }
      });
    },
  );

  signal.addEventListener(
    'abort',
    () => {
      idle?.cancel();
      dispose();
    },
    { once: true },
  );
}
