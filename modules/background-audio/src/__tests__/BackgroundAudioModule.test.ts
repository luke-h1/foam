import type {
  BackgroundAudioModule,
  BackgroundAudioNativeModule,
  LegacyBackgroundAudioNativeModule,
} from '../BackgroundAudio.types';

function loadWithNativeModule(
  nativeModule:
    | BackgroundAudioNativeModule
    | LegacyBackgroundAudioNativeModule
    | null,
): BackgroundAudioModule {
  jest.resetModules();
  jest.doMock('expo-modules-core', () => ({
    requireOptionalNativeModule: () => nativeModule,
  }));

  // SAFETY: `require` erases module typing; this reattaches the real type.
  return (
    require('../BackgroundAudioModule') as {
      default: BackgroundAudioModule;
    }
  ).default;
}

describe('BackgroundAudioModule', () => {
  test('passes the options through on a build with a media session', () => {
    const nativeModule: BackgroundAudioNativeModule = {
      evaluateJavascript: jest.fn(() => Promise.resolve(true)),
      setKeepMediaPlayingWhenHidden: jest.fn(),
      setPlaying: jest.fn(() => Promise.resolve()),
      start: jest.fn(),
      stop: jest.fn(),
    };

    const backgroundAudio = loadWithNativeModule(nativeModule);

    backgroundAudio.start({
      isLive: true,
      subtitle: 'chatting',
      title: 'sodapoppin',
    });

    expect(backgroundAudio.hasMediaSession).toBe(true);

    expect(jest.mocked(nativeModule.start).mock.calls).toEqual([
      [{ isLive: true, subtitle: 'chatting', title: 'sodapoppin' }],
    ]);
  });

  test('passes only the title to a build from before the media session', () => {
    const legacyModule: LegacyBackgroundAudioNativeModule = {
      setKeepMediaPlayingWhenHidden: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
    };

    const backgroundAudio = loadWithNativeModule(legacyModule);

    backgroundAudio.start({
      isLive: true,
      subtitle: 'chatting',
      title: 'sodapoppin',
    });

    expect(backgroundAudio.hasMediaSession).toBe(false);

    expect(jest.mocked(legacyModule.start).mock.calls).toEqual([
      ['sodapoppin'],
    ]);
  });

  test('reports no media session without the native module', () => {
    expect(loadWithNativeModule(null).hasMediaSession).toBe(false);
  });

  test('is unavailable without the native module, so the setting stays hidden', () => {
    expect(loadWithNativeModule(null).isAvailable).toBe(false);
  });

  test('is available on a build from before the media session', () => {
    const legacyModule: LegacyBackgroundAudioNativeModule = {
      setKeepMediaPlayingWhenHidden: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
    };

    expect(loadWithNativeModule(legacyModule).isAvailable).toBe(true);
  });
});
