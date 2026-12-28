import { type Href, router } from 'expo-router';

const NAV_DEDUPE_MS = 1000;

let lastNavKey = '';
let lastNavAt = 0;

type HrefObject = Exclude<Href, string>;

function hrefDedupeKey(href: HrefObject): string {
  return `${href.pathname}?${JSON.stringify(href.params ?? {})}`;
}

export function pushRouteOnce(href: HrefObject) {
  const now = Date.now();
  const key = hrefDedupeKey(href);

  if (key === lastNavKey && now - lastNavAt < NAV_DEDUPE_MS) {
    return;
  }

  lastNavKey = key;
  lastNavAt = now;
  router.push(href);
}
