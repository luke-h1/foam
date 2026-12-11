/**
 * Android WebView reports the page as hidden once the app leaves the
 * foreground, and the Twitch embed pauses on `visibilitychange`. Background
 * audio needs the embed to keep playing, so the page always reads as visible.
 */
export function buildTwitchPageVisibilityPinScript(): string {
  return TWITCH_PAGE_VISIBILITY_PIN_SCRIPT;
}

const TWITCH_PAGE_VISIBILITY_PIN_SCRIPT = `
(function() {
  try {
    Object.defineProperty(document, 'hidden', { configurable: true, get: function() { return false; } });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: function() { return 'visible'; } });
    document.addEventListener('visibilitychange', function(event) { event.stopImmediatePropagation(); }, true);
    window.addEventListener('pagehide', function(event) { event.stopImmediatePropagation(); }, true);
  } catch (e) {}
})();
true;`;
