import {
  type BumpOptions,
  changesetLevel,
  DEFAULT_NOTE,
  lastRelease,
  nextVersion,
  parseArgs,
  planBump,
  planPlatform,
  type PlatformPlan,
  strictVersion,
  whatsNew,
} from '../scripts/workflows/appVersionBump';
import type { Changeset } from '../scripts/workflows/changesetNotes';

const APP_CONFIG = `const IOS_VERSION = '1.0.16';
const ANDROID_VERSION = '1.0.0';
`;

function changeset(
  id: string,
  type: Changeset['releases'][number]['type'] | null,
  summary: string,
): Changeset {
  return {
    id,
    summary,
    releases: type ? [{ name: 'foam', type }] : [],
  };
}

const iosOnly: BumpOptions = { platforms: ['ios'], dryRun: false, bump: null };

describe('parseArgs', () => {
  test('reads the platform and flags', () => {
    expect(
      parseArgs(['both', '--dry-run', '--bump', 'minor']),
    ).toEqual<BumpOptions>({
      platforms: ['ios', 'android'],
      dryRun: true,
      bump: 'minor',
    });
  });

  test('rejects a missing or unknown platform', () => {
    expect(() => parseArgs([])).toThrow('Name the platform');

    expect(() => parseArgs(['web'])).toThrow('ios, android or both');
  });

  test('rejects an unknown bump level', () => {
    expect(() => parseArgs(['ios', '--bump', 'huge'])).toThrow(
      '--bump must be patch, minor or major',
    );
  });
});

describe('versions', () => {
  test('increments each level', () => {
    expect(nextVersion('1.2.3', 'patch')).toBe('1.2.4');

    expect(nextVersion('1.2.3', 'minor')).toBe('1.3.0');

    expect(nextVersion('1.2.3', 'major')).toBe('2.0.0');
  });

  test('rejects a version the stores do not accept', () => {
    for (const bad of ['1.2', '01.2.3', '1.2.3-beta', 'v1.2.3']) {
      expect(() => strictVersion(bad, 'IOS_VERSION')).toThrow(
        'is not a valid version',
      );
    }
  });

  test('finds the highest release tag for each platform', () => {
    const tags = [
      '1.0.9',
      '1.0.16',
      '1.0.16-internal',
      'android-1.0.0',
      'android-1.0.0-internal',
      'ota-0.0.38-27',
      'v0.0.37',
    ];

    expect(lastRelease(tags, 'ios')).toBe('1.0.16');

    expect(lastRelease(tags, 'android')).toBe('1.0.0');

    expect(lastRelease([], 'ios')).toBeNull();
  });
});

describe('changesets', () => {
  test('the highest bump wins', () => {
    expect(
      changesetLevel([
        changeset('a', 'patch', 'Fix.'),
        changeset('b', 'minor', 'Feature.'),
        changeset('c', null, ''),
      ]),
    ).toBe('minor');

    expect(changesetLevel([changeset('c', null, '')])).toBeNull();
  });

  test("What's New lists the notes, new before fixed", () => {
    expect(
      whatsNew([
        changeset('a', 'patch', 'Chat no longer freezes.'),
        changeset('b', 'minor', 'Background audio.'),
        changeset('c', null, ''),
      ]),
    ).toBe('- Background audio.\n- Chat no longer freezes.');
  });

  test("What's New falls back to the default note", () => {
    expect(whatsNew([changeset('c', null, '')])).toBe(DEFAULT_NOTE);
  });
});

describe('planPlatform', () => {
  test('bumps from the last release', () => {
    expect(
      planPlatform({
        platform: 'ios',
        current: '1.0.16',
        lastRelease: '1.0.16',
        level: 'minor',
      }),
    ).toEqual<PlatformPlan>({
      platform: 'ios',
      current: '1.0.16',
      lastRelease: '1.0.16',
      next: '1.1.0',
      write: true,
    });
  });

  test('keeps a version already set to the next release', () => {
    expect(
      planPlatform({
        platform: 'ios',
        current: '1.0.17',
        lastRelease: '1.0.16',
        level: 'patch',
      }).write,
    ).toBe(false);
  });

  test('stops when the version is ahead by a different bump', () => {
    expect(() =>
      planPlatform({
        platform: 'ios',
        current: '1.0.17',
        lastRelease: '1.0.16',
        level: 'minor',
      }),
    ).toThrow('To ship 1.0.17 as it is, pass --bump patch.');
  });

  test('stops when the version is behind the last release', () => {
    expect(() =>
      planPlatform({
        platform: 'android',
        current: '1.0.0',
        lastRelease: '1.0.2',
        level: 'patch',
      }),
    ).toThrow('Set it to 1.0.2 and run again.');
  });
});

describe('planBump', () => {
  test('writes the next version into app.config.ts', () => {
    const plan = planBump({
      options: iosOnly,
      appConfig: APP_CONFIG,
      changesets: [changeset('a', 'patch', 'Fix.')],
      tags: ['1.0.16'],
    });

    expect(plan.appConfig).toBe(`const IOS_VERSION = '1.0.17';
const ANDROID_VERSION = '1.0.0';
`);

    expect(plan.level).toBe('patch');
  });

  test('--bump overrides the changesets', () => {
    const plan = planBump({
      options: { ...iosOnly, bump: 'major' },
      appConfig: APP_CONFIG,
      changesets: [changeset('a', 'patch', 'Fix.')],
      tags: ['1.0.16'],
    });

    expect(plan.plans.map(item => item.next)).toEqual(['2.0.0']);
  });

  test('with no tag, bumps from the configured version', () => {
    const plan = planBump({
      options: { ...iosOnly, platforms: ['android'] },
      appConfig: APP_CONFIG,
      changesets: [],
      tags: [],
    });

    expect(plan.plans.map(item => item.next)).toEqual(['1.0.1']);
  });
});
