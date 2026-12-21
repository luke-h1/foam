import {
  type BumpOptions,
  type BumpPlan,
  findLastReleaseVersion,
  formatBumpReport,
  formatWhatsNew,
  highestBumpLevel,
  parseBumpArgs,
  planBump,
  planPlatform,
  type PlatformPlan,
} from '../scripts/workflows/appVersionBump';
import type { BumpLevel } from '../scripts/workflows/changesetNotes';

const APP_CONFIG = `const IOS_VERSION = '1.0.16';
const ANDROID_VERSION = '1.0.0';
`;

describe('parseBumpArgs', () => {
  test.each<[string, BumpOptions['platforms']]>([
    ['ios', ['ios']],
    ['android', ['android']],
    ['both', ['ios', 'android']],
  ])('the platform %s', (platform, platforms) => {
    expect(parseBumpArgs([platform])).toEqual<BumpOptions>({
      platforms,
      dryRun: false,
      bumpOverride: null,
      allowDirty: false,
    });
  });

  test.each<BumpLevel>(['patch', 'minor', 'major'])('--bump %s', bumpLevel => {
    expect(parseBumpArgs(['ios', '--bump', bumpLevel])).toEqual<BumpOptions>({
      platforms: ['ios'],
      dryRun: false,
      bumpOverride: bumpLevel,
      allowDirty: false,
    });
  });

  test('every flag', () => {
    expect(
      parseBumpArgs(['ios', '--dry-run', '--allow-dirty', '--bump=minor']),
    ).toEqual<BumpOptions>({
      platforms: ['ios'],
      dryRun: true,
      bumpOverride: 'minor',
      allowDirty: true,
    });
  });

  test.each([
    ['no platform', [], 'Name the platform: ios, android or both'],
    [
      'an unknown platform',
      ['web'],
      "The platform must be ios, android or both, not 'web'",
    ],
    ['a second platform', ['ios', 'android'], "Unknown argument 'android'"],
    [
      'an unknown bump level',
      ['ios', '--bump', 'huge'],
      "--bump must be patch, minor or major, not 'huge'",
    ],
  ])('%s', (_name, argv, message) => {
    expect(() => parseBumpArgs(argv)).toThrow(new Error(message));
  });

  test('an unknown flag', () => {
    expect(() => parseBumpArgs(['ios', '--force'])).toThrow(
      "Unknown option '--force'",
    );
  });

  test('--bump with no level', () => {
    expect(() => parseBumpArgs(['ios', '--bump'])).toThrow(
      "Option '--bump <value>' argument missing",
    );
  });
});

describe('highestBumpLevel', () => {
  test('no changesets', () => {
    expect(highestBumpLevel([])).toEqual(null);
  });

  test('only an empty changeset', () => {
    expect(highestBumpLevel([{ id: 'a', summary: '', releases: [] }])).toEqual(
      null,
    );
  });

  test('only a release with no bump', () => {
    expect(
      highestBumpLevel([
        { id: 'a', summary: '', releases: [{ name: 'foam', type: 'none' }] },
      ]),
    ).toEqual(null);
  });

  test.each<[BumpLevel, BumpLevel, BumpLevel]>([
    ['patch', 'patch', 'patch'],
    ['patch', 'minor', 'minor'],
    ['major', 'minor', 'major'],
  ])('%s with %s is %s', (first, second, highest) => {
    expect(
      highestBumpLevel([
        { id: 'a', summary: '', releases: [{ name: 'foam', type: first }] },
        { id: 'b', summary: '', releases: [{ name: 'foam', type: second }] },
      ]),
    ).toEqual(highest);
  });
});

describe('formatWhatsNew', () => {
  test('lists breaking, then new, then fixed', () => {
    expect(
      formatWhatsNew([
        {
          id: 'a',
          summary: 'Chat no longer freezes.',
          releases: [{ name: 'foam', type: 'patch' }],
        },
        {
          id: 'b',
          summary: 'Background audio.',
          releases: [{ name: 'foam', type: 'minor' }],
        },
        {
          id: 'c',
          summary: 'iOS 17 is gone.',
          releases: [{ name: 'foam', type: 'major' }],
        },
      ]),
    ).toEqual(
      '- iOS 17 is gone.\n- Background audio.\n- Chat no longer freezes.',
    );
  });

  test('no notes', () => {
    expect(formatWhatsNew([])).toEqual('Bug fixes and improvements.');
  });
});

describe('findLastReleaseVersion', () => {
  const tags = [
    '1.0.9',
    '1.0.16',
    '1.0.17-internal',
    'android-1.2.0',
    'android-1.10.0',
    'android-2.0.0-internal',
    'ota-0.0.38-27',
    'v3.0.0',
  ];

  test('the highest iOS tag, by number', () => {
    expect(findLastReleaseVersion(tags, 'ios')).toEqual('1.0.16');
  });

  test('the highest Android tag, by number', () => {
    expect(findLastReleaseVersion(tags, 'android')).toEqual('1.10.0');
  });

  test('a higher major beats a higher minor', () => {
    expect(findLastReleaseVersion(['2.0.0', '1.9.9'], 'ios')).toEqual('2.0.0');
  });

  test('no tags', () => {
    expect(findLastReleaseVersion([], 'ios')).toEqual(null);
  });
});

describe('planPlatform', () => {
  test.each<[BumpLevel, string]>([
    ['patch', '1.2.4'],
    ['minor', '1.3.0'],
    ['major', '2.0.0'],
  ])('a %s bump from the last release', (bumpLevel, nextVersion) => {
    expect(
      planPlatform({
        platform: 'ios',
        currentVersion: '1.2.3',
        lastReleaseVersion: '1.2.3',
        bumpLevel,
      }),
    ).toEqual<PlatformPlan>({
      platform: 'ios',
      currentVersion: '1.2.3',
      lastReleaseVersion: '1.2.3',
      nextVersion,
      needsWrite: true,
    });
  });

  test('no release yet', () => {
    expect(
      planPlatform({
        platform: 'ios',
        currentVersion: '0.0.0',
        lastReleaseVersion: null,
        bumpLevel: 'patch',
      }),
    ).toEqual<PlatformPlan>({
      platform: 'ios',
      currentVersion: '0.0.0',
      lastReleaseVersion: null,
      nextVersion: '0.0.1',
      needsWrite: true,
    });
  });

  test('a version already set to the next release', () => {
    expect(
      planPlatform({
        platform: 'ios',
        currentVersion: '1.0.17',
        lastReleaseVersion: '1.0.16',
        bumpLevel: 'patch',
      }),
    ).toEqual<PlatformPlan>({
      platform: 'ios',
      currentVersion: '1.0.17',
      lastReleaseVersion: '1.0.16',
      nextVersion: '1.0.17',
      needsWrite: false,
    });
  });

  test('a version already bumped, with nothing asking for another bump', () => {
    expect(
      planPlatform({
        platform: 'ios',
        currentVersion: '1.1.0',
        lastReleaseVersion: '1.0.16',
        bumpLevel: null,
      }),
    ).toEqual<PlatformPlan>({
      platform: 'ios',
      currentVersion: '1.1.0',
      lastReleaseVersion: '1.0.16',
      nextVersion: '1.1.0',
      needsWrite: false,
    });
  });

  test('ahead by a smaller bump', () => {
    expect(() =>
      planPlatform({
        platform: 'ios',
        currentVersion: '1.0.17',
        lastReleaseVersion: '1.0.16',
        bumpLevel: 'minor',
      }),
    ).toThrow(
      new Error(
        [
          'IOS_VERSION is 1.0.17, ahead of the last ios release 1.0.16.',
          'A minor release makes the next ios version 1.1.0.',
          'Set IOS_VERSION to 1.1.0 in app.config.ts.',
          'To ship 1.0.17 as it is, pass --bump patch.',
        ].join('\n'),
      ),
    );
  });

  test('ahead past the next version by no single bump', () => {
    expect(() =>
      planPlatform({
        platform: 'ios',
        currentVersion: '1.0.20',
        lastReleaseVersion: '1.0.16',
        bumpLevel: 'patch',
      }),
    ).toThrow(
      new Error(
        [
          'IOS_VERSION is 1.0.20, ahead of the last ios release 1.0.16.',
          'A patch release makes the next ios version 1.0.17.',
          'Set IOS_VERSION to 1.0.17 in app.config.ts.',
        ].join('\n'),
      ),
    );
  });

  test('ahead by no single bump, with nothing asking for a bump', () => {
    expect(() =>
      planPlatform({
        platform: 'ios',
        currentVersion: '1.0.20',
        lastReleaseVersion: '1.0.16',
        bumpLevel: null,
      }),
    ).toThrow(
      new Error(
        [
          'IOS_VERSION is 1.0.20, ahead of the last ios release 1.0.16.',
          'A patch release makes the next ios version 1.0.17.',
          'Set IOS_VERSION to 1.0.17 in app.config.ts.',
        ].join('\n'),
      ),
    );
  });

  test('ahead but short of the next version by no single bump', () => {
    expect(() =>
      planPlatform({
        platform: 'ios',
        currentVersion: '1.0.20',
        lastReleaseVersion: '1.0.16',
        bumpLevel: 'minor',
      }),
    ).toThrow(
      new Error(
        [
          'IOS_VERSION is 1.0.20, ahead of the last ios release 1.0.16.',
          'A minor release makes the next ios version 1.1.0.',
          'Set IOS_VERSION to 1.1.0 in app.config.ts.',
        ].join('\n'),
      ),
    );
  });

  test('behind the last release', () => {
    expect(() =>
      planPlatform({
        platform: 'android',
        currentVersion: '1.0.0',
        lastReleaseVersion: '1.0.2',
        bumpLevel: 'patch',
      }),
    ).toThrow(
      new Error(
        'ANDROID_VERSION is 1.0.0, behind the last android release 1.0.2. Set it to 1.0.2 and run again.',
      ),
    );
  });

  test.each(['1.2', '01.2.3', '1.2.3-beta', 'v1.2.3', ''])(
    "the version '%s' the stores do not accept",
    currentVersion => {
      expect(() =>
        planPlatform({
          platform: 'ios',
          currentVersion,
          lastReleaseVersion: null,
          bumpLevel: 'patch',
        }),
      ).toThrow(
        new Error(
          `IOS_VERSION in app.config.ts '${currentVersion}' is not a valid version. Use MAJOR.MINOR.PATCH with non-negative integers and no leading zeros, for example 1.2.3. The store version and the EAS runtime version cannot carry a pre-release or build part.`,
        ),
      );
    },
  );
});

describe('planBump', () => {
  test('both platforms from their own last release', () => {
    expect(
      planBump({
        options: {
          platforms: ['ios', 'android'],
          dryRun: false,
          bumpOverride: null,
          allowDirty: false,
        },
        appConfig: APP_CONFIG,
        changesets: [
          {
            id: 'a',
            summary: 'Fix.',
            releases: [{ name: 'foam', type: 'patch' }],
          },
        ],
        tags: ['1.0.16', 'android-1.0.0'],
      }),
    ).toEqual<BumpPlan>({
      platformPlans: [
        {
          platform: 'ios',
          currentVersion: '1.0.16',
          lastReleaseVersion: '1.0.16',
          nextVersion: '1.0.17',
          needsWrite: true,
        },
        {
          platform: 'android',
          currentVersion: '1.0.0',
          lastReleaseVersion: '1.0.0',
          nextVersion: '1.0.1',
          needsWrite: true,
        },
      ],
      updatedAppConfig: `const IOS_VERSION = '1.0.17';
const ANDROID_VERSION = '1.0.1';
`,
      bumpLevel: 'patch',
      changesetBumpLevel: 'patch',
      changelogVersion: '1.0.17',
      whatsNew: '- Fix.',
    });
  });

  test('Android only, with no tag and no changesets', () => {
    expect(
      planBump({
        options: {
          platforms: ['android'],
          dryRun: false,
          bumpOverride: null,
          allowDirty: false,
        },
        appConfig: APP_CONFIG,
        changesets: [],
        tags: [],
      }),
    ).toEqual<BumpPlan>({
      platformPlans: [
        {
          platform: 'android',
          currentVersion: '1.0.0',
          lastReleaseVersion: null,
          nextVersion: '1.0.1',
          needsWrite: true,
        },
      ],
      updatedAppConfig: `const IOS_VERSION = '1.0.16';
const ANDROID_VERSION = '1.0.1';
`,
      bumpLevel: 'patch',
      changesetBumpLevel: null,
      changelogVersion: null,
      whatsNew: 'Bug fixes and improvements.',
    });
  });

  test('--bump overrides the changesets', () => {
    expect(
      planBump({
        options: {
          platforms: ['ios'],
          dryRun: false,
          bumpOverride: 'major',
          allowDirty: false,
        },
        appConfig: APP_CONFIG,
        changesets: [
          {
            id: 'a',
            summary: 'Fix.',
            releases: [{ name: 'foam', type: 'patch' }],
          },
        ],
        tags: ['1.0.16'],
      }),
    ).toEqual<BumpPlan>({
      platformPlans: [
        {
          platform: 'ios',
          currentVersion: '1.0.16',
          lastReleaseVersion: '1.0.16',
          nextVersion: '2.0.0',
          needsWrite: true,
        },
      ],
      updatedAppConfig: `const IOS_VERSION = '2.0.0';
const ANDROID_VERSION = '1.0.0';
`,
      bumpLevel: 'major',
      changesetBumpLevel: 'patch',
      changelogVersion: '2.0.0',
      whatsNew: '- Fix.',
    });
  });
});

describe('formatBumpReport', () => {
  test('an iOS bump from the changesets', () => {
    expect(
      formatBumpReport(
        {
          platformPlans: [
            {
              platform: 'ios',
              currentVersion: '1.0.16',
              lastReleaseVersion: '1.0.16',
              nextVersion: '1.0.17',
              needsWrite: true,
            },
          ],
          updatedAppConfig: APP_CONFIG,
          bumpLevel: 'patch',
          changesetBumpLevel: 'patch',
          changelogVersion: '1.0.17',
          whatsNew: '- Fix.',
        },
        {
          platforms: ['ios'],
          dryRun: false,
          bumpOverride: null,
          allowDirty: false,
        },
      ),
    ).toEqual([
      'App version bump',
      '',
      'Bump: patch (the highest changeset)',
      'ios: last release 1.0.16. IOS_VERSION 1.0.16 -> 1.0.17',
      'CHANGELOG.md: gets the 1.0.17 entry, and the changeset files are deleted.',
      '',
      "What's New for ios 1.0.17:",
      '',
      '- Fix.',
      '',
      'Warning: IOS_VERSION and ANDROID_VERSION are the EAS runtime versions.',
      '  Builds on ios 1.0.16 stop getting OTA updates from the first update published with 1.0.17.',
      '  Run this only for a native release.',
    ]);
  });

  test('a dry run with --bump and a version already set', () => {
    expect(
      formatBumpReport(
        {
          platformPlans: [
            {
              platform: 'ios',
              currentVersion: '1.1.0',
              lastReleaseVersion: '1.0.16',
              nextVersion: '1.1.0',
              needsWrite: false,
            },
          ],
          updatedAppConfig: APP_CONFIG,
          bumpLevel: 'minor',
          changesetBumpLevel: null,
          changelogVersion: '1.1.0',
          whatsNew: 'Bug fixes and improvements.',
        },
        {
          platforms: ['ios'],
          dryRun: true,
          bumpOverride: 'minor',
          allowDirty: false,
        },
      ),
    ).toEqual([
      'Dry run: nothing is written.',
      '',
      'Bump: minor (--bump minor)',
      'ios: last release 1.0.16. IOS_VERSION is already 1.1.0',
      'CHANGELOG.md: would get the 1.1.0 entry, and the changeset files would be deleted.',
      '',
      "What's New for ios 1.1.0:",
      '',
      'Bug fixes and improvements.',
      '',
      'Warning: IOS_VERSION and ANDROID_VERSION are the EAS runtime versions.',
      '  Builds on ios 1.0.16 stop getting OTA updates from the first update published with 1.1.0.',
      '  Run this only for a native release.',
    ]);
  });

  test('an untagged Android release with no changesets', () => {
    expect(
      formatBumpReport(
        {
          platformPlans: [
            {
              platform: 'android',
              currentVersion: '1.0.0',
              lastReleaseVersion: null,
              nextVersion: '1.0.1',
              needsWrite: true,
            },
          ],
          updatedAppConfig: APP_CONFIG,
          bumpLevel: 'patch',
          changesetBumpLevel: null,
          changelogVersion: null,
          whatsNew: 'Bug fixes and improvements.',
        },
        {
          platforms: ['android'],
          dryRun: false,
          bumpOverride: null,
          allowDirty: false,
        },
      ),
    ).toEqual([
      'App version bump',
      '',
      'Bump: patch (no changesets, so a patch release)',
      'android: last release not tagged. ANDROID_VERSION 1.0.0 -> 1.0.1',
      'CHANGELOG.md: unchanged. An Android-only release does not consume the changesets.',
      '',
      "What's New for android 1.0.1:",
      '',
      'Bug fixes and improvements.',
      '',
      'Warning: IOS_VERSION and ANDROID_VERSION are the EAS runtime versions.',
      '  Builds on android 1.0.0 stop getting OTA updates from the first update published with 1.0.1.',
      '  Run this only for a native release.',
    ]);
  });
});
