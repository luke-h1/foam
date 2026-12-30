import { getPreferences } from '@app/store/preference-store';
import type { SanitisedEmote } from '@app/types/emote';
import { chunk } from '@app/utils/collection/chunk';
import {
  needsEmotePrefetch,
  prefetchEmoteBatch,
} from '@app/utils/image/prefetchEmoteBatch';

import {
  buildEmoteMenuProviders,
  type EmoteMenuDataInput,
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

export async function prefetchInitialEmotePickerImages(
  data: EmoteMenuDataInput,
  signal: AbortSignal,
): Promise<void> {
  const [first] = buildEmoteMenuProviders(data);

  if (first) {
    // Four rows at the widest grid.
    await prefetchEmotePickerImages(takeProviderEmotes(first, 32), signal);
  }
}
