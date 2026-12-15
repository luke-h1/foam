import { getBackgroundAudioArtworkUrl } from '../getBackgroundAudioArtworkUrl';

describe('getBackgroundAudioArtworkUrl', () => {
  test('no thumbnail', () => {
    expect(getBackgroundAudioArtworkUrl(undefined)).toEqual(undefined);
  });

  test('an empty thumbnail', () => {
    expect(getBackgroundAudioArtworkUrl('')).toEqual(undefined);
  });

  test('a live thumbnail template', () => {
    const thumbnailUrl =
      'https://static-cdn.jtvnw.net/previews-ttv/live_user_sodapoppin-{width}x{height}.jpg';

    expect(getBackgroundAudioArtworkUrl(thumbnailUrl)).toEqual(
      'https://static-cdn.jtvnw.net/previews-ttv/live_user_sodapoppin-640x360.jpg',
    );
  });

  test('a VOD thumbnail template with percent-prefixed placeholders', () => {
    const thumbnailUrl =
      'https://static-cdn.jtvnw.net/cf_vods/d1m7jfoe9zdc1j/abc/thumb/thumb0-%{width}x%{height}.jpg';

    expect(getBackgroundAudioArtworkUrl(thumbnailUrl)).toEqual(
      'https://static-cdn.jtvnw.net/cf_vods/d1m7jfoe9zdc1j/abc/thumb/thumb0-640x360.jpg',
    );
  });

  test('a thumbnail with no placeholders', () => {
    const thumbnailUrl = 'https://static-cdn.jtvnw.net/thumb/fixed-320x180.jpg';

    expect(getBackgroundAudioArtworkUrl(thumbnailUrl)).toEqual(thumbnailUrl);
  });

  test('a Twitch 404 placeholder image', () => {
    const thumbnailUrl =
      'https://vod-secure.twitch.tv/_404/404_processing_{width}x{height}.png';

    expect(getBackgroundAudioArtworkUrl(thumbnailUrl)).toEqual(undefined);
  });

  test('a processing placeholder without the _404 folder', () => {
    const thumbnailUrl =
      'https://vod-secure.twitch.tv/404_processing_{width}x{height}.png';

    expect(getBackgroundAudioArtworkUrl(thumbnailUrl)).toEqual(undefined);
  });

  test('a 404 folder without the processing name', () => {
    const thumbnailUrl =
      'https://vod-secure.twitch.tv/_404/missing-{width}x{height}.png';

    expect(getBackgroundAudioArtworkUrl(thumbnailUrl)).toEqual(undefined);
  });

  test('a channel login that contains _404', () => {
    const thumbnailUrl =
      'https://static-cdn.jtvnw.net/previews-ttv/live_user_viewer_404-{width}x{height}.jpg';

    expect(getBackgroundAudioArtworkUrl(thumbnailUrl)).toEqual(
      'https://static-cdn.jtvnw.net/previews-ttv/live_user_viewer_404-640x360.jpg',
    );
  });
});
