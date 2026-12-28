import { type Href, router } from 'expo-router';

const PUSH_DEDUPE_WINDOW_MS = 1000;

let lastPushedRouteKey = '';
let lastPushedAtMs = 0;

type HrefObject = Exclude<Href, string>;

function hrefDedupeKey(href: HrefObject): string {
  return `${href.pathname}?${JSON.stringify(href.params ?? {})}`;
}

export function pushRouteOnce(href: HrefObject) {
  const nowMs = Date.now();
  const key = hrefDedupeKey(href);

  if (
    key === lastPushedRouteKey &&
    nowMs - lastPushedAtMs < PUSH_DEDUPE_WINDOW_MS
  ) {
    return;
  }

  lastPushedRouteKey = key;
  lastPushedAtMs = nowMs;
  router.push(href);
}
