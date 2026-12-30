import { observe } from '@legendapp/state';

import {
  isEmotePrefetchIncomplete,
  prefetchEmoteBatch,
} from '@app/lib/expo-image/prefetchEmoteBatch';
import { getCurrentEmoteData } from '@app/store/chat/actions/channel-load';
import { getChannelPersonalEmotes } from '@app/store/chat/actions/personal-emotes';
import { chatStore$ } from '@app/store/chat/observables/chat-store';
import { getPreferences, preferences$ } from '@app/store/preference-store';
import type { SanitisedEmote } from '@app/types/emote';
import { chunk } from '@app/utils/collection/chunk';
import { runWhenIdle } from '@app/utils/runWhenIdle';

import { MAX_PICKER_COLUMNS } from '../constants';
import {
  buildEmoteMenuProviders,
  type EmoteMenuProvider,
} from './emoteMenuData';
import { getEmotePickerDisplayUrl } from './emotePickerDisplayUrl';

const PREFETCH_ROWS_PER_PROVIDER = 4;
const BATCH_SIZE = 4;

export async function prefetchEmotePickerImages(
  emotes: SanitisedEmote[],
  signal?: AbortSignal,
): Promise<void> {
  if (emotes.length === 0 || signal?.aborted) {
    return;
  }

  const urls = new Set<string>();
  const { disableEmoteAnimations } = getPreferences();

  for (const emote of emotes) {
    const url = getEmotePickerDisplayUrl(emote, disableEmoteAnimations);

    if (
      !url ||
      url.startsWith('data:') ||
      url.startsWith('file://') ||
      !isEmotePrefetchIncomplete(url)
    ) {
      continue;
    }

    urls.add(url);
  }

  for (const batch of chunk([...urls], BATCH_SIZE)) {
    if (signal?.aborted) {
      return;
    }

    try {
      // oxlint-disable-next-line react-doctor/async-await-in-loop -- batches are intentionally sequential to avoid a network flood
      await prefetchEmoteBatch(batch);
    } catch {
      // The picker can load these images on demand.
    }
  }
}

export function selectProviderEmotesForPrefetch(
  provider: EmoteMenuProvider,
  columns: number,
  isActiveProvider = false,
): SanitisedEmote[] {
  const limit =
    columns * PREFETCH_ROWS_PER_PROVIDER * (isActiveProvider ? 3 : 1);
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

export function prefetchFirstProviderOnChange(
  channelId: string,
  userId: string,
  signal: AbortSignal,
): void {
  let scheduledPrefetch: ReturnType<typeof runWhenIdle> | undefined;

  const stopWatching = observe(
    () => {
      chatStore$.personalEmotesVersion.get();

      const cache$ = chatStore$.persisted.channelCaches[channelId];

      return {
        personalEmotes: getChannelPersonalEmotes(channelId)[userId],
        show7TvEmotes: preferences$.show7TvEmotes.get(),
        showTwitchEmotes: preferences$.showTwitchEmotes.get(),
        showBttvEmotes: preferences$.showBttvEmotes.get(),
        showFFzEmotes: preferences$.showFFzEmotes.get(),
        disableEmoteAnimations: preferences$.disableEmoteAnimations.get(),
        subscriberProfiles: cache$?.twitchSubscriberChannelProfiles.get(),
      };
    },
    ({ value, previous }) => {
      if (
        !value ||
        (previous &&
          previous.show7TvEmotes === value.show7TvEmotes &&
          previous.showTwitchEmotes === value.showTwitchEmotes &&
          previous.showBttvEmotes === value.showBttvEmotes &&
          previous.showFFzEmotes === value.showFFzEmotes &&
          previous.disableEmoteAnimations === value.disableEmoteAnimations &&
          previous.personalEmotes === value.personalEmotes &&
          previous.subscriberProfiles === value.subscriberProfiles)
      ) {
        return;
      }

      scheduledPrefetch?.cancel();

      scheduledPrefetch = runWhenIdle(() => {
        if (
          signal.aborted ||
          chatStore$.currentChannelId.peek() !== channelId
        ) {
          return;
        }

        const [firstProvider] = buildEmoteMenuProviders({
          ...getCurrentEmoteData(channelId),
          sevenTvPersonalEmotes: value.show7TvEmotes
            ? value.personalEmotes
            : undefined,
          twitchSubscriberChannelProfiles: value.subscriberProfiles,
        });

        if (firstProvider) {
          void prefetchEmotePickerImages(
            selectProviderEmotesForPrefetch(firstProvider, MAX_PICKER_COLUMNS),
            signal,
          );
        }
      });
    },
  );

  signal.addEventListener(
    'abort',
    () => {
      scheduledPrefetch?.cancel();
      stopWatching();
    },
    { once: true },
  );
}
