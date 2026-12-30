import { prefetchToDisk } from '@app/utils/image/prefetchToDisk';
import { boundedSetAdd } from '@app/utils/object/boundedSetAdd';

const pendingPrefetchesByUrl = new Map<string, Promise<boolean>>();
const prefetchedUrls = new Set<string>();
const MAX_PREFETCHED_URLS = 1500;

export function isEmotePrefetchIncomplete(url: string): boolean {
  return !prefetchedUrls.has(url);
}

export async function prefetchEmoteBatch(batch: string[]): Promise<boolean> {
  const urls = batch.filter(
    url => !pendingPrefetchesByUrl.has(url) && isEmotePrefetchIncomplete(url),
  );

  if (!urls.length) {
    return true;
  }

  const request = prefetchToDisk(urls);
  urls.forEach(url => pendingPrefetchesByUrl.set(url, request));

  try {
    const success = await request;

    if (success) {
      urls.forEach(url =>
        boundedSetAdd(prefetchedUrls, url, MAX_PREFETCHED_URLS),
      );
    }

    return success;
  } finally {
    urls.forEach(url => pendingPrefetchesByUrl.delete(url));
  }
}

export async function prefetchChatEmoteBatch(
  batch: string[],
): Promise<boolean> {
  const pendingPrefetches = batch
    .map(url => pendingPrefetchesByUrl.get(url))
    .filter(request => request !== undefined);

  if (pendingPrefetches.length) {
    await Promise.allSettled(pendingPrefetches);
  }

  return prefetchEmoteBatch(batch);
}
