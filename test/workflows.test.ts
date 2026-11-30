import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  buildChatPerformanceComment,
  buildCurrentTable,
  buildHighlightedSummary,
  readCurrentEntries,
  writeChatPerformanceComment,
} from '../scripts/workflows/chat-performance-comment';
import { getCommandErrorMessage } from '../scripts/workflows/github-actions';
import {
  compareFingerprints,
  decideDeployType,
  getCriticalOtaIndexCachePath,
  getFinalReleaseTag,
  getFingerprintCachePrefix,
  getPreliminaryReleaseTag,
  parsePublishedUpdateJson,
  readAppVersion,
} from '../scripts/workflows/otaOrNativeDeployDecision';
import {
  parseCurrentRolloutPercentage,
  validateTargetPercentage,
} from '../scripts/workflows/otaRolloutPercentage';
import {
  requireBucketName,
  restoreEntries,
  type S3Copier,
  saveEntries,
} from '../scripts/workflows/s3Cache';
import {
  appendVariant,
  getVariantMeta,
  isVariant,
  sentryDistFor,
  variantLabel,
} from '../scripts/workflows/variant';
import {
  androidPackageNames,
  getBuildVariant,
  type GoogleServiceFileProblem,
  plistBundleId,
  verifyGoogleServiceFiles,
} from '../scripts/workflows/verifyGoogleServiceFiles';

interface RecordedUpload {
  local: string;
  remote: string;
}

interface MemoryCopier {
  copier: S3Copier;
  uploads: RecordedUpload[];
}

function createMemoryCopier(remotes: string[] = []): MemoryCopier {
  const available = new Set(remotes);
  const uploads: RecordedUpload[] = [];

  return {
    uploads,
    copier: {
      download: source => available.has(source),
      upload: (local, remote) => {
        uploads.push({ local, remote });
      },
    },
  };
}

describe('otaOrNativeDeployDecision', () => {
  describe('getFingerprintCachePrefix', () => {
    test('builds the branch and variant scoped S3 prefix', () => {
      expect(
        getFingerprintCachePrefix({
          bucket: 'foam-release-cache',
          branch: 'main',
          variant: 'production',
        }),
      ).toBe('s3://foam-release-cache/fingerprints/main/production');
    });

    test('escapes branch names so each branch remains one S3 path segment', () => {
      expect(
        getFingerprintCachePrefix({
          bucket: 'foam-release-cache',
          branch: 'feature/ota-cache',
          variant: 'testflight',
        }),
      ).toBe(
        's3://foam-release-cache/fingerprints/feature%2Fota-cache/testflight',
      );
    });
  });

  describe('getCriticalOtaIndexCachePath', () => {
    test('builds the variant scoped S3 path', () => {
      expect(
        getCriticalOtaIndexCachePath({
          bucket: 'foam-release-cache',
          variant: 'production',
        }),
      ).toBe('s3://foam-release-cache/ota-critical-index/production/index');
    });
  });

  describe('compareFingerprints', () => {
    test('marks first run as changed when no previous fingerprints exist', () => {
      expect(
        compareFingerprints(
          { ios: null, android: null },
          { ios: 'ios-a', android: 'android-a' },
        ),
      ).toBe(true);
    });

    test('returns false when both fingerprints match', () => {
      expect(
        compareFingerprints(
          { ios: 'ios-a', android: 'android-a' },
          { ios: 'ios-a', android: 'android-a' },
        ),
      ).toBe(false);
    });

    test('returns true when either fingerprint changes', () => {
      expect(
        compareFingerprints(
          { ios: 'ios-a', android: 'android-a' },
          { ios: 'ios-b', android: 'android-a' },
        ),
      ).toBe(true);
    });
  });

  describe('decideDeployType', () => {
    test('prefers manual ota selection', () => {
      expect(decideDeployType('ota', true)).toBe('ota');
    });

    test('prefers manual build selection', () => {
      expect(decideDeployType('build', false)).toBe('build');
    });

    test('chooses build when native fingerprints changed', () => {
      expect(decideDeployType('auto', true)).toBe('build');
    });

    test('chooses ota when native fingerprints did not change', () => {
      expect(decideDeployType('auto', false)).toBe('ota');
    });
  });

  describe('tag generation', () => {
    test('uses ota-pending as the preliminary ota tag', () => {
      expect(getPreliminaryReleaseTag('1.2.3', 'ota')).toBe('ota-pending');
    });

    test('uses the app version as the preliminary production native tag', () => {
      expect(getPreliminaryReleaseTag('1.2.3', 'build', 'production')).toBe(
        '1.2.3',
      );
    });

    test('uses variant scoped preliminary native tags for non-production variants', () => {
      expect(getPreliminaryReleaseTag('1.2.3', 'build', 'internal')).toBe(
        '1.2.3-internal',
      );
    });

    test('uses ota-pending for final ota releases because ota tags are not tracked', () => {
      expect(
        getFinalReleaseTag({
          deployType: 'ota',
          variant: 'production',
          version: '1.2.3',
          platform: 'ios',
        }),
      ).toBe('ota-pending');
    });

    test('does not variant scope final ota tags because ota tags are not tracked', () => {
      expect(
        getFinalReleaseTag({
          deployType: 'ota',
          variant: 'internal',
          version: '1.2.3',
          platform: 'ios',
        }),
      ).toBe('ota-pending');
    });

    test('uses the app version for final production native tags', () => {
      expect(
        getFinalReleaseTag({
          deployType: 'build',
          variant: 'production',
          version: '1.2.3',
          platform: 'ios',
        }),
      ).toBe('1.2.3');
    });

    test('uses variant scoped final native tags for non-production variants', () => {
      expect(
        getFinalReleaseTag({
          deployType: 'build',
          variant: 'testflight',
          version: '1.2.3',
          platform: 'ios',
        }),
      ).toBe('1.2.3-testflight');
    });

    test('prefixes an Android build tag', () => {
      expect(
        getFinalReleaseTag({
          deployType: 'build',
          variant: 'production',
          version: '1.0.0',
          platform: 'android',
        }),
      ).toBe('android-1.0.0');
    });

    test('prefixes an Android build tag and keeps the variant suffix', () => {
      expect(
        getFinalReleaseTag({
          deployType: 'build',
          variant: 'internal',
          version: '1.0.0',
          platform: 'android',
        }),
      ).toBe('android-1.0.0-internal');
    });

    test('does not prefix a tag for a release on both platforms', () => {
      expect(
        getFinalReleaseTag({
          deployType: 'build',
          variant: 'production',
          version: '1.2.3',
          platform: 'all',
        }),
      ).toBe('1.2.3');
    });
  });

  describe('app version', () => {
    const appConfig =
      "const variant = 'production';\nconst IOS_VERSION = '1.0.12';\nconst ANDROID_VERSION = '1.0.0';\n";

    test('reads the iOS version from app.config.ts', () => {
      expect(readAppVersion(appConfig)).toBe('1.0.12');
    });

    test('reads the Android version for an Android release', () => {
      expect(readAppVersion(appConfig, 'android')).toBe('1.0.0');
    });

    test('reads the iOS version for a release on both platforms', () => {
      expect(readAppVersion(appConfig, 'all')).toBe('1.0.12');
    });

    test('throws when app.config.ts has no IOS_VERSION line', () => {
      expect(() => readAppVersion("const variant = 'production';")).toThrow(
        'IOS_VERSION',
      );
    });

    test('throws when app.config.ts has no ANDROID_VERSION line', () => {
      expect(() =>
        readAppVersion("const IOS_VERSION = '1.0.12';", 'android'),
      ).toThrow('ANDROID_VERSION');
    });
  });

  describe('parsePublishedUpdateJson', () => {
    test('extracts ios, android, and group ids from eas update json', () => {
      expect(
        parsePublishedUpdateJson(
          JSON.stringify([
            { id: 'ios-1', group: 'group-1', platform: 'ios' },
            { id: 'android-1', group: 'group-1', platform: 'android' },
          ]),
        ),
      ).toEqual({
        iosUpdateId: 'ios-1',
        androidUpdateId: 'android-1',
        updateGroupId: 'group-1',
      });
    });

    test('returns empty ids for invalid json', () => {
      expect(parsePublishedUpdateJson('not-json')).toEqual({
        iosUpdateId: '',
        androidUpdateId: '',
        updateGroupId: '',
      });
    });
  });
});

describe('otaRolloutPercentage', () => {
  describe('parseCurrentRolloutPercentage', () => {
    test('extracts rollout percentage from eas update:view output', () => {
      expect(
        parseCurrentRolloutPercentage(`
Update group ID  abc123
Rollout Percentage  25%
        `),
      ).toBe('25');
    });

    test('returns null when no rollout percentage exists', () => {
      expect(parseCurrentRolloutPercentage('No rollout here')).toBeNull();
    });
  });

  describe('validateTargetPercentage', () => {
    test('accepts whole-number percentages in range', () => {
      expect(validateTargetPercentage('100')).toBe(100);
    });

    test('rejects non-integer input', () => {
      expect(() => validateTargetPercentage('12.5')).toThrow(
        'target_percentage must be an integer between 1 and 100.',
      );
    });

    test('rejects out-of-range input', () => {
      expect(() => validateTargetPercentage('0')).toThrow(
        'target_percentage must be an integer between 1 and 100.',
      );
    });
  });
});

describe('s3Cache', () => {
  describe('requireBucketName', () => {
    test('accepts a bare bucket name', () => {
      expect(() => requireBucketName('foam-release-cache')).not.toThrow();
    });

    test('rejects an s3 uri', () => {
      expect(() => requireBucketName('s3://foam-release-cache')).toThrow(
        'Expected an S3 bucket name',
      );
    });

    test('rejects a value containing a path segment', () => {
      expect(() =>
        requireBucketName('foam-release-cache/fingerprints'),
      ).toThrow('Expected an S3 bucket name');
    });

    test('rejects an empty value', () => {
      expect(() => requireBucketName('')).toThrow('Expected an S3 bucket name');
    });
  });

  describe('restoreEntries', () => {
    test('counts only the entries the copier could download', () => {
      const { copier } = createMemoryCopier(['s3://bucket/prefix/ios']);

      expect(
        restoreEntries(copier, [
          { remote: 's3://bucket/prefix/ios', local: '/tmp/ios' },
          { remote: 's3://bucket/prefix/android', local: '/tmp/android' },
        ]),
      ).toBe(1);
    });
  });

  describe('saveEntries', () => {
    test('uploads existing files and throws when a file is missing by default', () => {
      const dir = mkdtempSync(join(tmpdir(), 'foam-s3-'));
      const iosPath = join(dir, 'ios');
      const androidPath = join(dir, 'android');

      try {
        writeFileSync(iosPath, 'ios-hash\n', 'utf8');
        const { copier, uploads } = createMemoryCopier();

        saveEntries(copier, [{ local: iosPath, remote: 's3://bucket/ios' }]);

        expect(uploads).toEqual([
          { local: iosPath, remote: 's3://bucket/ios' },
        ]);

        expect(() =>
          saveEntries(copier, [
            { local: androidPath, remote: 's3://bucket/android' },
          ]),
        ).toThrow('Cache file does not exist');
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  });
});

describe('verifyGoogleServiceFiles', () => {
  const androidFileFor = (...packageNames: string[]) =>
    JSON.stringify({
      client: packageNames.map(packageName => ({
        client_info: { android_client_info: { package_name: packageName } },
      })),
    });

  const iosFileFor = (bundleId: string) =>
    `<plist><dict><key>BUNDLE_ID</key><string>${bundleId}</string></dict></plist>`;

  test('reads the package names out of a Firebase android file', () => {
    expect(
      androidPackageNames(androidFileFor('com.lhowsam.foam_tv', 'other')),
    ).toEqual(['com.lhowsam.foam_tv', 'other']);
  });

  test('reads the bundle id out of a GoogleService-Info plist', () => {
    expect(plistBundleId(iosFileFor('foam-tv'))).toEqual('foam-tv');
  });

  test('accepts files that match the variant', () => {
    expect(
      verifyGoogleServiceFiles({
        variant: 'production',
        androidContents: androidFileFor('com.lhowsam.foam_tv'),
        iosContents: iosFileFor('foam-tv'),
      }),
    ).toEqual([]);
  });

  test('errors when the android file has no client for the variant', () => {
    const [problem] = verifyGoogleServiceFiles({
      variant: 'production',
      androidContents: androidFileFor('com.lhowsam.foam.internal'),
      iosContents: iosFileFor('foam-tv'),
    });

    expect(problem).toEqual<GoogleServiceFileProblem>({
      severity: 'error',
      file: './google-services-prod.json',
      message:
        "has no client for 'com.lhowsam.foam_tv'. It has 'com.lhowsam.foam.internal'. Add the app in Firebase and re-upload the file to the variant's secret.",
    });
  });

  test('errors when the android file is not valid JSON', () => {
    const [problem] = verifyGoogleServiceFiles({
      variant: 'production',
      androidContents: 'not json',
      iosContents: iosFileFor('foam-tv'),
    });

    expect(problem?.severity).toEqual('error');
  });

  test('accepts an ios plist whose bundle id is another variant', () => {
    expect(
      verifyGoogleServiceFiles({
        variant: 'internal',
        androidContents: androidFileFor('com.lhowsam.foam.internal'),
        iosContents: iosFileFor('com.lhowsam.foam'),
      }),
    ).toEqual([]);
  });

  test('errors when the plist has no bundle id at all', () => {
    const [problem] = verifyGoogleServiceFiles({
      variant: 'production',
      androidContents: androidFileFor('com.lhowsam.foam_tv'),
      iosContents: '<plist><dict></dict></plist>',
    });

    expect(problem?.severity).toEqual('error');
  });

  test('rejects a variant the app config does not define', () => {
    expect(() => getBuildVariant('nope')).toThrow('Unsupported variant: nope');
  });
});

describe('variant', () => {
  test('maps each variant to its Sentry dist', () => {
    expect(sentryDistFor('production')).toBe('foam-tv');

    expect(sentryDistFor('internal')).toBe('foam-tv-internal');

    expect(sentryDistFor('testflight')).toBe('foam-tv-testflight');
  });

  test('maps each variant to its release label', () => {
    expect(variantLabel('production')).toBe('Production');

    expect(variantLabel('testflight')).toBe('TestFlight');

    expect(variantLabel('preview')).toBe('Preview');
  });

  test('appends the tag suffix only for non-production variants', () => {
    expect(appendVariant('1.2.3', 'production')).toBe('1.2.3');

    expect(appendVariant('1.2.3', 'internal')).toBe('1.2.3-internal');

    expect(appendVariant('1.2.3', 'preview')).toBe('1.2.3-preview');
  });

  test('recognises known variants and rejects unknown ones', () => {
    expect(isVariant('production')).toBe(true);

    expect(isVariant('e2e')).toBe(false);
  });

  test('throws for an unsupported variant', () => {
    expect(() => getVariantMeta('e2e')).toThrow('Unsupported variant: e2e');
  });
});

describe('release notes', () => {
  const changelog = [
    '# Changelog',
    '',
    '## 1.2.3 - 2026-11-17',
    '',
    '### Fixed',
    '',
    '- The player no longer stalls after a network change.',
    '',
    '## 1.2.2 - 2026-11-01',
    '',
    '### New',
    '',
    '- Chat shows replies.',
    '',
  ].join('\n');

  function releaseNotes(...args: string[]): string {
    return execFileSync('bun', ['scripts/release-notes.ts', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }

  test('show prints the body of one recorded version', () => {
    const dir = mkdtempSync(join(tmpdir(), 'foam-release-notes-'));
    const changelogPath = join(dir, 'CHANGELOG.md');
    writeFileSync(changelogPath, changelog, 'utf8');

    try {
      expect(
        releaseNotes(
          'show',
          '--version',
          '1.2.3',
          '--changelog',
          changelogPath,
        ),
      ).toBe(
        '### Fixed\n\n- The player no longer stalls after a network change.\n',
      );

      expect(() =>
        releaseNotes(
          'show',
          '--version',
          '9.9.9',
          '--changelog',
          changelogPath,
        ),
      ).toThrow('has no section for 9.9.9');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a flag with no operand is an error', () => {
    expect(() => releaseNotes('pending', '--level')).toThrow(
      '--level needs a value',
    );
  });

  test('release refuses an option token as the version and writes nothing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'foam-release-notes-'));
    const changelogPath = join(dir, 'CHANGELOG.md');
    writeFileSync(changelogPath, changelog, 'utf8');
    const changesetsBefore = readdirSync('.changeset');

    try {
      expect(() =>
        releaseNotes(
          'release',
          '--version',
          '--date',
          '2026-11-17',
          '--changelog',
          changelogPath,
        ),
      ).toThrow('--version needs a value');

      expect(readFileSync(changelogPath, 'utf8')).toBe(changelog);

      expect(readdirSync('.changeset')).toEqual(changesetsBefore);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('getCommandErrorMessage', () => {
  test('prefers a trimmed stderr when present', () => {
    const error = Object.assign(new Error('boom'), {
      stderr: '  detailed failure  ',
    });

    expect(getCommandErrorMessage(error)).toBe('detailed failure');
  });

  test('falls back to the error message when stderr is empty', () => {
    const error = Object.assign(new Error('plain message'), { stderr: '' });

    expect(getCommandErrorMessage(error)).toBe('plain message');
  });

  test('returns a generic message for non-Error values', () => {
    expect(getCommandErrorMessage('weird')).toBe('Unknown command failure');
  });
});

describe('chat performance comment workflow', () => {
  test('ignores reassure metadata rows when reading current measurements', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'foam-reassure-'));
    const perfPath = join(tempDir, 'current.perf');

    try {
      writeFileSync(
        perfPath,
        [
          JSON.stringify({ metadata: { version: 1 } }),
          JSON.stringify({
            name: 'renders rows',
            type: 'render',
            runs: 3,
            meanDuration: 12.345,
            stdevDuration: 1.234,
            meanCount: 2,
          }),
          '',
        ].join('\n'),
        'utf8',
      );

      expect(readCurrentEntries(perfPath)).toEqual([
        {
          name: 'renders rows',
          type: 'render',
          runs: 3,
          meanDuration: 12.345,
          stdevDuration: 1.234,
          meanCount: 2,
        },
      ]);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('formats an empty current table with a plain fallback', () => {
    expect(buildCurrentTable([])).toBe(
      'No Reassure measurements were written.',
    );
  });

  test('renders current measurements as a syntax-highlighted diff block', () => {
    const red = '\u{1F534}';
    const green = '\u{1F7E2}';
    const yellow = '\u{1F7E1}';

    const table = buildCurrentTable(
      [
        {
          name: 'slower rows',
          type: 'render',
          runs: 3,
          meanDuration: 12.345,
          stdevDuration: 1.234,
        },
        {
          name: 'faster rows',
          type: 'render',
          runs: 3,
          meanDuration: 8.345,
          stdevDuration: 0.234,
        },
        {
          name: 'noisy rows',
          type: 'render',
          runs: 3,
          meanDuration: 10,
          stdevDuration: 2,
        },
      ],
      [
        `| slower rows | render | 10.0 ms -> 12.0 ms ${red} |`,
        `| faster rows | render | 12.0 ms -> 10.0 ms ${green} |`,
        `| noisy rows | render | noisy ${yellow} |`,
      ].join('\n'),
    );

    expect(table).toContain('```diff');

    expect(table).toContain('  Scenario');

    expect(table).toContain('Typical time swing');

    expect(table).toContain('- slower rows');

    expect(table).toContain('+ faster rows');

    expect(table).toContain('! noisy rows');
  });

  test('colors measurements against the base run when the report has no marker', () => {
    const table = buildCurrentTable(
      [
        {
          name: 'slower rows',
          type: 'render',
          runs: 3,
          meanDuration: 12,
        },
        {
          name: 'faster rows',
          type: 'render',
          runs: 3,
          meanDuration: 8,
        },
      ],
      '',
      [
        {
          name: 'slower rows',
          type: 'render',
          runs: 3,
          meanDuration: 10,
        },
        {
          name: 'faster rows',
          type: 'render',
          runs: 3,
          meanDuration: 10,
        },
      ],
    );

    expect(table).toContain('- slower rows');

    expect(table).toContain('+ faster rows');
  });

  test('builds a failure comment with current measurements and report details', () => {
    expect(
      buildChatPerformanceComment({
        entries: [
          {
            name: 'renders rows',
            type: 'render',
            runs: 3,
            meanDuration: 12.345,
            stdevDuration: 1.234,
            meanCount: 2,
          },
        ],
        report: 'Regression detected',
        runUrl: 'https://github.com/luke-h1/foam/actions/runs/1',
        status: 'failure',
      }),
    ).toContain('  renders rows  12.35ms');
  });

  test('builds a syntax-highlighted diff summary for the comment', () => {
    const red = '\u{1F534}';
    const green = '\u{1F7E2}';
    const yellow = '\u{1F7E1}';

    expect(
      buildHighlightedSummary({
        entries: [
          {
            name: 'renders rows',
            type: 'render',
            runs: 3,
            meanDuration: 12.345,
          },
        ],
        report: [
          '### Significant Changes To Duration',
          `| slower rows | render | 10.0 ms -> 12.0 ms ${red} |`,
          `| faster rows | render | 12.0 ms -> 10.0 ms ${green} |`,
          '## Warnings',
          `- ${yellow} noisy benchmark`,
        ].join('\n'),
        status: 'success',
      }),
    ).toBe(
      [
        '```diff',
        '+ Performance job passed',
        '! Reassure scenarios measured: 1',
        '! ### Significant Changes To Duration',
        `- | slower rows | render | 10.0 ms -> 12.0 ms ${red} |`,
        `+ | faster rows | render | 12.0 ms -> 10.0 ms ${green} |`,
        '! ## Warnings',
        `! - ${yellow} noisy benchmark`,
        '```',
      ].join('\n'),
    );
  });

  test('includes the highlighted result before the measurement table', () => {
    const comment = buildChatPerformanceComment({
      entries: [],
      report: '',
      runUrl: '',
      status: 'failure',
    });

    expect(comment).toContain(
      [
        '### Highlighted result',
        '```diff',
        '- Performance job failed',
        '! Reassure scenarios measured: 0',
        '```',
      ].join('\n'),
    );
  });

  test('writes the comment to a nested output path', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'foam-reassure-'));
    const reassureDir = join(tempDir, '.reassure');
    const outputPath = join(tempDir, 'nested', 'pr-comment.md');

    try {
      mkdirSync(reassureDir);

      writeFileSync(
        join(reassureDir, 'current.perf'),
        JSON.stringify({
          name: 'renders rows',
          type: 'render',
          runs: 1,
          meanDuration: 2,
        }),
        'utf8',
      );

      writeFileSync(join(reassureDir, 'output.md'), 'Comparison', 'utf8');

      writeChatPerformanceComment({
        currentPath: join(reassureDir, 'current.perf'),
        outputPath,
        reportPath: join(reassureDir, 'output.md'),
        runUrl: '',
        status: 'success',
      });

      expect(readFileSync(outputPath, 'utf8')).toContain(
        '## Chat Performance passed',
      );
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
