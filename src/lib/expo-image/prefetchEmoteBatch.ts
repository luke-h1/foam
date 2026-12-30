import { prefetchToDisk } from '@app/utils/image/prefetchToDisk';

const pending = new Map<string, Promise<boolean>>();
const warmed = new Set<string>();
const MAX_TRACKED = 1500;

export function needsEmotePrefetch(url: string): boolean {
  return !warmed.has(url);
}

export async function prefetchEmoteBatch(batch: string[]): Promise<boolean> {
  const urls = batch.filter(
    url => !pending.has(url) && needsEmotePrefetch(url),
  );

  if (!urls.length) {
    return true;
  }

  const request = prefetchToDisk(urls);
  urls.forEach(url => pending.set(url, request));

  try {
    const success = await request;

    if (!success) {
      return false;
    }

    urls.forEach(url => warmed.add(url));

    if (warmed.size > MAX_TRACKED) {
      const excess = Array.from(warmed).slice(0, warmed.size - MAX_TRACKED);
      excess.forEach(url => warmed.delete(url));
    }

    return true;
  } finally {
    urls.forEach(url => pending.delete(url));
  }
}

export async function prefetchChatEmoteBatch(
  batch: string[],
): Promise<boolean> {
  // Give chat one attempt of its own if the picker fails.
  const shared = batch
    .map(url => pending.get(url))
    .filter(request => request !== undefined);

  if (shared.length) {
    await Promise.allSettled(shared);
  }

  return prefetchEmoteBatch(batch);
}
