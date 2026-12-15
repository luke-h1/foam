import { buildTwitchPlayPauseClickScript } from '../buildTwitchPlayPauseClickScript';

function runWithButtonState(script: string, playerState: string) {
  const click = jest.fn();

  const document = {
    querySelector: (selector: string) =>
      selector === '[data-a-target="player-play-pause-button"]'
        ? {
            click,
            getAttribute: (name: string) =>
              name === 'data-a-player-state' ? playerState : null,
          }
        : null,
  };

  // oxlint-disable-next-line react-doctor/no-eval -- runs the injected page script against a fake document
  new Function('document', script)(document);

  return click;
}

describe('buildTwitchPlayPauseClickScript', () => {
  test('clicks the Twitch button when its state matches', () => {
    const click = runWithButtonState(
      buildTwitchPlayPauseClickScript('paused'),
      'paused',
    );

    expect(click).toHaveBeenCalledTimes(1);
  });

  test('leaves the Twitch button alone when it is already in the other state', () => {
    const click = runWithButtonState(
      buildTwitchPlayPauseClickScript('paused'),
      'playing',
    );

    expect(click).not.toHaveBeenCalled();
  });
});
