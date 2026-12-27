import { buildTwitchPlayPauseClickScript } from './buildTwitchPlayPauseClickScript';

/**
 * WebKit records that the video was playing when the app goes to the
 * background, and a later pause does not clear that. It then starts the paused
 * video again when the app comes back. This refuses that start, until
 * `window.__foamReleasePause` runs or shortly after the page is visible.
 */
export function buildTwitchStayPausedScript(): string {
  return `
(function() {
  if (!document.hidden) { return; }
  if (window.__foamReleasePause) { window.__foamReleasePause(); }

  function refuse(event) {
    if (window.__foamKeepPlaying) { return; }
    ${buildTwitchPlayPauseClickScript('playing')}
    event.target.pause();
  }

  var releaseTimer;

  function onVisibilityChange() {
    clearTimeout(releaseTimer);
    if (!document.hidden) { releaseTimer = setTimeout(release, 2000); }
  }

  function release() {
    clearTimeout(releaseTimer);
    document.removeEventListener('play', refuse, true);
    document.removeEventListener('playing', refuse, true);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }

  window.__foamReleasePause = release;
  document.addEventListener('play', refuse, true);
  document.addEventListener('playing', refuse, true);
  document.addEventListener('visibilitychange', onVisibilityChange);
})();`;
}
