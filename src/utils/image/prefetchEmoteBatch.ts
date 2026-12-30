import { prefetchToDisk } from './prefetchToDisk';

const pending = new Set<string>();
const warmed = new Set<string>();
const MAX_TRACKED = 1500;

export function needsEmotePrefetch(url: string): boolean {
  return !pending.has(url) && !warmed.has(url);
}

export async function prefetchEmoteBatch(batch: string[]): Promise<boolean> {
  // Chat and the picker can request the same scale while another batch runs.
  const urls = batch.filter(needsEmotePrefetch);

  if (!urls.length) {
    return true;
  }

  urls.forEach(url => pending.add(url));

  try {
    const success = await prefetchToDisk(urls);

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
