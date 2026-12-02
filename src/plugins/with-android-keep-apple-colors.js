const {
  createRunOncePlugin,
  withDangerousMod,
} = require('@expo/config-plugins');

const fs = require('node:fs');
const path = require('node:path');

const KEEP_FILE = 'app/src/main/res/raw/keep.xml';

/**
 * @bacons/apple-colors resolves every AppleColors value on Android to
 * PlatformColor('@color/<name>'), looked up by name from the JS bundle at
 * runtime. Nothing in Java/Kotlin/XML references those colors, so release
 * resource shrinking (enableShrinkResourcesInReleaseBuilds) strips them and
 * ColorPropConverter throws "None of the paths in the resource_paths array
 * resolved to a color resource" (e.g. Form Separator's borderBottomColor).
 * A tools:keep entry per color keeps them in the shrunk APK/AAB.
 */
const getAppleColorNames = projectRoot => {
  const specPath = require.resolve('@bacons/apple-colors/spec.json', {
    paths: [projectRoot],
  });
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  return spec.colors.map(({ systemName }) => systemName);
};

const withAndroidKeepAppleColors = config =>
  withDangerousMod(config, [
    'android',
    configWithMod => {
      const names = getAppleColorNames(configWithMod.modRequest.projectRoot);
      const keep = names.map(name => `@color/${name}`).join(',');
      const target = path.join(
        configWithMod.modRequest.platformProjectRoot,
        KEEP_FILE,
      );
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(
        target,
        `<?xml version="1.0" encoding="utf-8"?>\n<resources xmlns:tools="http://schemas.android.com/tools"\n    tools:keep="${keep}" />\n`,
      );
      return configWithMod;
    },
  ]);

module.exports = createRunOncePlugin(
  withAndroidKeepAppleColors,
  'android-keep-apple-colors',
  '1.0.0',
);
