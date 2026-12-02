export function buildTwitchVodPlaybackScript(): string {
  return `
(function() {
  if (window.__foamVodPlaybackInstalled) { return true; }
  window.__foamVodPlaybackInstalled = true;

  function postProgress(payload) {
    try {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'vodProgress',
        payload: payload
      }));
    } catch (e) {}
  }

  var lastReportedSecond = -1;
  var lastReportedDuration = -1;
  var requestedPlaybackRate = 1;

  function reportProgress(video) {
    var time = video.currentTime;
    var duration = video.duration;
    if (!isFinite(time) || time < 0) { return; }
    var second = Math.floor(time);
    var knownDuration = isFinite(duration) && duration > 0 ? duration : null;
    if (second === lastReportedSecond && knownDuration === lastReportedDuration) { return; }
    lastReportedSecond = second;
    lastReportedDuration = knownDuration;
    postProgress(knownDuration === null
      ? { currentTime: time }
      : { currentTime: time, duration: knownDuration });
  }

  function applyPlaybackRate(video) {
    if (video.playbackRate !== requestedPlaybackRate) {
      video.playbackRate = requestedPlaybackRate;
    }
  }

  window.__foamSeekTo = function(seconds) {
    var video = document.querySelector('video');
    if (!video || !isFinite(seconds)) { return; }
    var duration = video.duration;
    var maxSeconds = isFinite(duration) && duration > 0 ? duration : seconds;
    video.currentTime = Math.min(Math.max(seconds, 0), maxSeconds);
    lastReportedSecond = -1;
    reportProgress(video);
  };

  window.__foamSetPlaybackRate = function(rate) {
    if (!isFinite(rate) || rate <= 0) { return; }
    requestedPlaybackRate = rate;
    var video = document.querySelector('video');
    if (video) { applyPlaybackRate(video); }
  };

  var rateWatchedVideo = null;

  // Twitch resets the element's rate after a seek or a quality switch, and a
  // replacement element starts at 1x. A quality switch on the same element
  // fires only ratechange.
  function keepPlaybackRate(video) {
    if (rateWatchedVideo === video) { return; }
    rateWatchedVideo = video;
    applyPlaybackRate(video);
    ['loadeddata', 'play', 'ratechange', 'seeked'].forEach(function(eventName) {
      video.addEventListener(eventName, function() { applyPlaybackRate(video); });
    });
  }

  setInterval(function() {
    var video = document.querySelector('video');
    if (!video) { return; }
    keepPlaybackRate(video);
    reportProgress(video);
  }, 1000);
  return true;
})();
true;`;
}
