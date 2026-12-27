import type { SettingsMenuRow, SettingsMenuSection } from '../settingsMenu';

const originalVariant = process.env.EXPO_PUBLIC_APP_VARIANT;

function devtoolsRouteLabels(
  variant: typeof process.env.EXPO_PUBLIC_APP_VARIANT,
): string[] {
  process.env.EXPO_PUBLIC_APP_VARIANT = variant;

  let rows: SettingsMenuRow[] = [];

  jest.isolateModules(() => {
    rows = require('../settingsMenu').DEVTOOLS_ROUTES;
  });

  return rows.map(row => row.label);
}

function appRowLabels(isBackgroundAudioAvailable: boolean): string[] {
  let sections: SettingsMenuSection[] = [];

  jest.isolateModules(() => {
    jest.doMock('@modules/background-audio/src/BackgroundAudioModule', () => ({
      __esModule: true,
      default: { isAvailable: isBackgroundAudioAvailable },
    }));

    sections = require('../settingsMenu').getSettingsMenuSections({
      updateRows: [],
      shouldShowDevTools: false,
    });
  });

  const appSection = sections.find(section => section.title === 'App');

  return appSection?.rows.map(row => row.label) ?? [];
}

afterEach(() => {
  process.env.EXPO_PUBLIC_APP_VARIANT = originalVariant;
});

describe('DEVTOOLS_ROUTES', () => {
  test('lists Storybook in a dev-tools build', () => {
    expect(devtoolsRouteLabels('development')).toContain('Storybook');
  });

  test('leaves out Storybook in a production build, where the route redirects', () => {
    expect(devtoolsRouteLabels('production')).not.toContain('Storybook');
  });
});

describe('getSettingsMenuSections', () => {
  test('lists Audio when the build supports background audio', () => {
    expect(appRowLabels(true)).toEqual([
      'Audio',
      'Haptics',
      'Storage',
      'Privacy',
    ]);
  });

  test('leaves out Audio when the build has no background audio module', () => {
    expect(appRowLabels(false)).toEqual(['Haptics', 'Storage', 'Privacy']);
  });
});
