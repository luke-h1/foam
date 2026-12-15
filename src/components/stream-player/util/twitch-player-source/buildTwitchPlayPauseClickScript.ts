/**
 * Twitch's player keeps its own play state. After `video.pause()` it stops
 * loading a live stream, and `video.play()` alone leaves the video waiting for
 * data. Its play-pause button changes both states together.
 */
export function buildTwitchPlayPauseClickScript(
  whenState: 'paused' | 'playing',
): string {
  return (
    '(function() { var b = document.querySelector(\'[data-a-target="player-play-pause-button"]\');' +
    ` if (b && b.getAttribute('data-a-player-state') === '${whenState}') { b.click(); } })();`
  );
}
