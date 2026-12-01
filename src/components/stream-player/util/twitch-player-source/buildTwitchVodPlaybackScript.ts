/**
 * Posts `vodProgress` once a second while the position or duration changes,
 * and exposes `window.__foamSeekTo(seconds)` for the overlay's seek bar.
 */
export function buildTwitchVodPlaybackScript(): string {
  return `
(function() {
  if (window.__foamVodPlaybackInstalled) { return true; }
  window.__foamVodPlaybackInstalled = true;

  function post(payload) {
    try {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'vodProgress',
        payload: payload
      }));
    } catch (e) {}
  }

  var lastSecond = -1;
  var lastDuration = -1;

  function report(video) {
    var time = video.currentTime;
    var duration = video.duration;
    if (!isFinite(time) || time < 0) { return; }
    var second = Math.floor(time);
    var knownDuration = isFinite(duration) && duration > 0 ? duration : null;
    if (second === lastSecond && knownDuration === lastDuration) { return; }
    lastSecond = second;
    lastDuration = knownDuration;
    post(knownDuration === null
      ? { currentTime: time }
      : { currentTime: time, duration: knownDuration });
  }

  window.__foamSeekTo = function(seconds) {
    var video = document.querySelector('video');
    if (!video || !isFinite(seconds)) { return false; }
    var duration = video.duration;
    var max = isFinite(duration) && duration > 0 ? duration : seconds;
    video.currentTime = Math.min(Math.max(seconds, 0), max);
    report(video);
    return true;
  };

  setInterval(function() {
    var video = document.querySelector('video');
    if (video) { report(video); }
  }, 1000);
  return true;
})();
true;`;
}
