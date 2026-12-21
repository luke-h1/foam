import { replaceAppVersion } from '../scripts/workflows/otaOrNativeDeployDecision';

const APP_CONFIG = `const IOS_VERSION = '1.0.16';
const ANDROID_VERSION = '1.0.0';
`;

describe('replaceAppVersion', () => {
  test('the iOS version', () => {
    expect(replaceAppVersion(APP_CONFIG, 'ios', '2.0.0')).toEqual(
      `const IOS_VERSION = '2.0.0';
const ANDROID_VERSION = '1.0.0';
`,
    );
  });

  test('the Android version', () => {
    expect(replaceAppVersion(APP_CONFIG, 'android', '2.0.0')).toEqual(
      `const IOS_VERSION = '1.0.16';
const ANDROID_VERSION = '2.0.0';
`,
    );
  });

  test('all platforms writes the iOS version', () => {
    expect(replaceAppVersion(APP_CONFIG, 'all', '2.0.0')).toEqual(
      `const IOS_VERSION = '2.0.0';
const ANDROID_VERSION = '1.0.0';
`,
    );
  });

  test('a config with no version line', () => {
    expect(() =>
      replaceAppVersion("const IOS_VERSION = '1.0.16';\n", 'android', '2.0.0'),
    ).toThrow(
      new Error(
        "Could not find a line like `const ANDROID_VERSION = '1.0.0';` in app.config.ts",
      ),
    );
  });
});
