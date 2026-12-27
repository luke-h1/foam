import { buildTwitchStayPausedScript } from '../buildTwitchStayPausedScript';
import {
  type PlayerScriptPage,
  resetPlayerPage,
  runPlayerScript,
} from './__fixtures__/twitchPlayerSource.fixture';

const setHidden = (hidden: boolean) => {
  jest.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  document.dispatchEvent(new Event('visibilitychange'));
};

function addPausedVideo() {
  const element = document.createElement('video');
  const pause = jest.fn();
  element.pause = pause;
  document.body.append(element);

  return { pause, start: () => element.dispatchEvent(new Event('play')) };
}

describe('buildTwitchStayPausedScript', () => {
  let page: PlayerScriptPage;

  beforeEach(() => {
    jest.useFakeTimers();
    resetPlayerPage();
  });

  afterEach(() => {
    page.window.__foamReleasePause?.();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('pauses the video again when WebKit starts it as the app comes back', () => {
    const video = addPausedVideo();
    setHidden(true);
    page = runPlayerScript(buildTwitchStayPausedScript());

    setHidden(false);
    video.start();

    expect(video.pause).toHaveBeenCalledTimes(1);
  });

  test('lets the user play the video', () => {
    const video = addPausedVideo();
    setHidden(true);
    page = runPlayerScript(buildTwitchStayPausedScript());

    page.window.__foamReleasePause?.();
    video.start();

    expect(video.pause).not.toHaveBeenCalled();
  });

  test('stops refusing 2 seconds after the page is visible', () => {
    const video = addPausedVideo();
    setHidden(true);
    page = runPlayerScript(buildTwitchStayPausedScript());

    setHidden(false);
    jest.advanceTimersByTime(2000);
    video.start();

    expect(video.pause).not.toHaveBeenCalled();
  });

  test('keeps refusing when the app goes back to the background within 2 seconds', () => {
    const video = addPausedVideo();
    setHidden(true);
    page = runPlayerScript(buildTwitchStayPausedScript());

    setHidden(false);
    jest.advanceTimersByTime(1000);
    setHidden(true);
    jest.advanceTimersByTime(5000);
    setHidden(false);
    video.start();

    expect(video.pause).toHaveBeenCalledTimes(1);
  });

  test('does not fight the native loop that keeps the stream playing', () => {
    const video = addPausedVideo();
    setHidden(true);
    page = runPlayerScript(buildTwitchStayPausedScript());

    page.window.__foamKeepPlaying = true;
    video.start();

    expect(video.pause).not.toHaveBeenCalled();
  });

  test('does nothing for a pause in the open app', () => {
    const video = addPausedVideo();
    setHidden(false);
    page = runPlayerScript(buildTwitchStayPausedScript());

    video.start();

    expect(video.pause).not.toHaveBeenCalled();
  });
});
