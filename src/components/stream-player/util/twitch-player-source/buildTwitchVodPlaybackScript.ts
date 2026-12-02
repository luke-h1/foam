/**
 * Posts `vodProgress` once a second while the position or duration changes,
 * and exposes `window.__foamSeekTo(seconds)` and
 * `window.__foamSetPlaybackRate(rate)` for the overlay.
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
  var playbackRate = 1;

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

  function applyPlaybackRate(video) {
    if (video.playbackRate !== playbackRate) {
      video.playbackRate = playbackRate;
    }
  }

  window.__foamSeekTo = function(seconds) {
    var video = document.querySelector('video');
    if (!video || !isFinite(seconds)) { return false; }
    var duration = video.duration;
    var max = isFinite(duration) && duration > 0 ? duration : seconds;
    video.currentTime = Math.min(Math.max(seconds, 0), max);
    lastSecond = -1;
    report(video);
    return true;
  };

  window.__foamSetPlaybackRate = function(rate) {
    if (!isFinite(rate) || rate <= 0) { return false; }
    playbackRate = rate;
    var video = document.querySelector('video');
    if (video) { applyPlaybackRate(video); }
    return true;
  };

  var attachedVideo = null;

  // Twitch resets the element's rate after a seek or a quality switch.
  function attach(video) {
    if (attachedVideo === video) { return; }
    attachedVideo = video;
    ['loadeddata', 'play', 'seeked'].forEach(function(name) {
      video.addEventListener(name, function() { applyPlaybackRate(video); });
    });
  }

  setInterval(function() {
    var video = document.querySelector('video');
    if (!video) { return; }
    attach(video);
    report(video);
  }, 1000);
  return true;
})();
true;`;
}
