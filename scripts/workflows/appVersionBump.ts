import { parseArgs } from 'node:util';
import {
  BUMP_LEVELS_HIGHEST_FIRST,
  formatBullet,
  groupNotesByBumpLevel,
} from './changesetNotes';
import type { BumpLevel, Changeset } from './changesetNotes';
import {
  type Platform,
  readAppVersion,
  releaseTagPrefix,
  versionConstant,
  replaceAppVersion,
} from './otaOrNativeDeployDecision';

type AppPlatform = Exclude<Platform, 'all'>;

export interface BumpOptions {
  platforms: AppPlatform[];
  dryRun: boolean;
  bumpOverride: BumpLevel | null;
  allowDirty: boolean;
}

interface PlatformVersionState {
  platform: AppPlatform;
  currentVersion: string;
  lastReleaseVersion: string | null;
}

export interface PlatformPlan extends PlatformVersionState {
  nextVersion: string;
  needsWrite: boolean;
}

interface BumpInput {
  options: BumpOptions;
  appConfig: string;
  changesets: Changeset[];
  tags: string[];
}

export interface BumpPlan {
  platformPlans: PlatformPlan[];
  updatedAppConfig: string;
  bumpLevel: BumpLevel;
  changesetBumpLevel: BumpLevel | null;
  changelogVersion: string | null;
  whatsNew: string;
}

export const DEFAULT_WHATS_NEW = 'Bug fixes and improvements.';

export const USAGE = `Usage: bun run version:app <ios|android|both> [--dry-run] [--bump patch|minor|major] [--allow-dirty]

Set the next app version from the pending changesets.

The highest bump among the changesets (major, then minor, then patch) applies
to the last released version of each platform. With no changesets that carry a
bump, the release is a patch with the note "${DEFAULT_WHATS_NEW}".

An iOS bump also writes CHANGELOG.md under the new version and deletes the
changeset files. An Android-only bump leaves the notes pending.

IOS_VERSION and ANDROID_VERSION in app.config.ts are the EAS runtime versions.
A bump stops OTA updates for builds on the old version. Run this only for a
native release.

Options:
  --dry-run       Print the plan and the What's New text. Change no files.
  --bump LEVEL    Use patch, minor or major instead of the changesets.
  --allow-dirty   Run with uncommitted changes in the working tree.
  -h, --help      Show this help.`;

const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

type VersionParts = [number, number, number];

function parseVersion(text: string, label: string): VersionParts {
  const match = VERSION_PATTERN.exec(text);
  if (!match) {
    throw new Error(
      `${label} '${text}' is not a valid version. Use MAJOR.MINOR.PATCH with non-negative integers and no leading zeros, for example 1.2.3. The store version and the EAS runtime version cannot carry a pre-release or build part.`,
    );
  }

  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareVersions(a: string, b: string): number {
  const left = parseVersion(a, 'The version');
  const right = parseVersion(b, 'The version');

  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

function bumpVersion(version: string, bumpLevel: BumpLevel): string {
  const [major, minor, patch] = parseVersion(version, 'The version');
  switch (bumpLevel) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
  }
}

function parseBumpLevel(text: string): BumpLevel {
  const bumpLevel = BUMP_LEVELS_HIGHEST_FIRST.find(
    candidate => candidate === text,
  );
  if (!bumpLevel) {
    throw new Error(`--bump must be patch, minor or major, not '${text}'`);
  }

  return bumpLevel;
}

function parsePlatforms(text: string): AppPlatform[] {
  switch (text) {
    case 'ios':
    case 'android':
      return [text];
    case 'both':
      return ['ios', 'android'];
    default:
      throw new Error(
        `The platform must be ios, android or both, not '${text}'`,
      );
  }
}

export function parseBumpArgs(argv: string[]): BumpOptions {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean' },
      bump: { type: 'string' },
      'allow-dirty': { type: 'boolean' },
    },
  });

  const [platform, extraArg] = positionals;
  if (extraArg !== undefined) {
    throw new Error(`Unknown argument '${extraArg}'`);
  }

  if (platform === undefined) {
    throw new Error('Name the platform: ios, android or both');
  }

  return {
    platforms: parsePlatforms(platform),
    dryRun: values['dry-run'] ?? false,
    bumpOverride:
      values.bump === undefined ? null : parseBumpLevel(values.bump),
    allowDirty: values['allow-dirty'] ?? false,
  };
}

export function highestBumpLevel(changesets: Changeset[]): BumpLevel | null {
  const releaseTypes = new Set(
    changesets.flatMap(changeset =>
      changeset.releases.map(release => release.type),
    ),
  );

  return (
    BUMP_LEVELS_HIGHEST_FIRST.find(bumpLevel => releaseTypes.has(bumpLevel)) ??
    null
  );
}

export function formatWhatsNew(changesets: Changeset[]): string {
  const notesByBumpLevel = groupNotesByBumpLevel(changesets);
  const notes = BUMP_LEVELS_HIGHEST_FIRST.flatMap(
    bumpLevel => notesByBumpLevel.get(bumpLevel) ?? [],
  );

  return notes.length > 0
    ? notes.map(formatBullet).join('\n')
    : DEFAULT_WHATS_NEW;
}

export function findLastReleaseVersion(
  tags: string[],
  platform: AppPlatform,
): string | null {
  const prefix = releaseTagPrefix(platform);

  const versions = tags
    .filter(tag => tag.startsWith(prefix))
    .map(tag => tag.slice(prefix.length))
    .filter(version => VERSION_PATTERN.test(version))
    .sort(compareVersions);

  return versions.at(-1) ?? null;
}

function formatAheadOfReleaseError(
  platform: AppPlatform,
  currentVersion: string,
  lastReleaseVersion: string,
  nextVersion: string,
  bumpLevel: BumpLevel,
): string {
  const constant = versionConstant(platform);
  const bumpLevelToCurrent = BUMP_LEVELS_HIGHEST_FIRST.find(
    candidate => bumpVersion(lastReleaseVersion, candidate) === currentVersion,
  );

  const lines = [
    `${constant} is ${currentVersion}, ahead of the last ${platform} release ${lastReleaseVersion}.`,
    `A ${bumpLevel} release makes the next ${platform} version ${nextVersion}.`,
    `Set ${constant} to ${nextVersion} in app.config.ts.`,
  ];

  if (bumpLevelToCurrent) {
    lines.push(
      `To ship ${currentVersion} as it is, pass --bump ${bumpLevelToCurrent}.`,
    );
  }

  return lines.join('\n');
}

interface PlanPlatformOptions extends PlatformVersionState {
  bumpLevel: BumpLevel | null;
}

export function planPlatform({
  platform,
  currentVersion,
  lastReleaseVersion,
  bumpLevel,
}: PlanPlatformOptions): PlatformPlan {
  const constant = versionConstant(platform);
  parseVersion(currentVersion, `${constant} in app.config.ts`);

  const baseVersion = lastReleaseVersion ?? currentVersion;

  if (compareVersions(currentVersion, baseVersion) < 0) {
    throw new Error(
      `${constant} is ${currentVersion}, behind the last ${platform} release ${baseVersion}. Set it to ${baseVersion} and run again.`,
    );
  }

  const isAhead = compareVersions(currentVersion, baseVersion) > 0;

  const isOneBumpAhead = BUMP_LEVELS_HIGHEST_FIRST.some(
    candidate => bumpVersion(baseVersion, candidate) === currentVersion,
  );

  if (isAhead && isOneBumpAhead && bumpLevel === null) {
    return {
      platform,
      currentVersion,
      lastReleaseVersion,
      nextVersion: currentVersion,
      needsWrite: false,
    };
  }

  const nextVersion = bumpVersion(baseVersion, bumpLevel ?? 'patch');

  if (isAhead && currentVersion !== nextVersion) {
    throw new Error(
      formatAheadOfReleaseError(
        platform,
        currentVersion,
        baseVersion,
        nextVersion,
        bumpLevel ?? 'patch',
      ),
    );
  }

  return {
    platform,
    currentVersion,
    lastReleaseVersion,
    nextVersion,
    needsWrite: !isAhead,
  };
}

export function planBump(input: BumpInput): BumpPlan {
  const changesetBumpLevel = highestBumpLevel(input.changesets);
  const bumpLevel = input.options.bumpOverride ?? changesetBumpLevel ?? 'patch';

  const platformPlans = input.options.platforms.map(platform =>
    planPlatform({
      platform,
      currentVersion: readAppVersion(input.appConfig, platform),
      lastReleaseVersion: findLastReleaseVersion(input.tags, platform),
      bumpLevel: input.options.bumpOverride ?? changesetBumpLevel,
    }),
  );

  return {
    platformPlans,
    updatedAppConfig: platformPlans.reduce(
      (text, plan) => replaceAppVersion(text, plan.platform, plan.nextVersion),
      input.appConfig,
    ),
    bumpLevel,
    changesetBumpLevel,
    changelogVersion:
      platformPlans.find(plan => plan.platform === 'ios')?.nextVersion ?? null,
    whatsNew: formatWhatsNew(input.changesets),
  };
}

function bumpLevelSource(plan: BumpPlan, options: BumpOptions): string {
  if (options.bumpOverride) {
    return `--bump ${options.bumpOverride}`;
  }

  return plan.changesetBumpLevel
    ? 'the highest changeset'
    : 'no changesets, so a patch release';
}

export function formatBumpReport(
  plan: BumpPlan,
  options: BumpOptions,
): string[] {
  const changelogLine = plan.changelogVersion
    ? `CHANGELOG.md: ${options.dryRun ? 'would get' : 'gets'} the ${plan.changelogVersion} entry, and the changeset files ${options.dryRun ? 'would be' : 'are'} deleted.`
    : 'CHANGELOG.md: unchanged. An Android-only release does not consume the changesets.';

  return [
    options.dryRun ? 'Dry run: nothing is written.' : 'App version bump',
    '',
    `Bump: ${plan.bumpLevel} (${bumpLevelSource(plan, options)})`,
    ...plan.platformPlans.map(platformPlan => {
      const constant = versionConstant(platformPlan.platform);
      const action = platformPlan.needsWrite
        ? `${constant} ${platformPlan.currentVersion} -> ${platformPlan.nextVersion}`
        : `${constant} is already ${platformPlan.nextVersion}`;
      return `${platformPlan.platform}: last release ${platformPlan.lastReleaseVersion ?? 'not tagged'}. ${action}`;
    }),
    changelogLine,
    '',
    `What's New for ${plan.platformPlans.map(platformPlan => `${platformPlan.platform} ${platformPlan.nextVersion}`).join(', ')}:`,
    '',
    plan.whatsNew,
    '',
    'Warning: IOS_VERSION and ANDROID_VERSION are the EAS runtime versions.',
    ...plan.platformPlans.map(
      platformPlan =>
        `  Builds on ${platformPlan.platform} ${platformPlan.lastReleaseVersion ?? platformPlan.currentVersion} stop getting OTA updates from the first update published with ${platformPlan.nextVersion}.`,
    ),
    '  Run this only for a native release.',
  ];
}
