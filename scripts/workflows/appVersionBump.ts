import { parseArgs as parseArgv } from 'node:util';
import { BUMP_ORDER, bullet, collectNotes } from './changesetNotes';
import type { Changeset } from './changesetNotes';
import { readAppVersion, writeAppVersion } from './otaOrNativeDeployDecision';

export type AppPlatform = 'ios' | 'android';
export type Level = 'major' | 'minor' | 'patch';

export interface BumpOptions {
  platforms: AppPlatform[];
  dryRun: boolean;
  bump: Level | null;
}

export interface PlatformPlan {
  platform: AppPlatform;
  current: string;
  lastRelease: string | null;
  next: string;
  write: boolean;
}

export interface BumpInput {
  options: BumpOptions;
  appConfig: string;
  changesets: Changeset[];
  tags: string[];
}

export interface BumpPlan {
  plans: PlatformPlan[];
  appConfig: string;
  level: Level;
  changesetLevel: Level | null;
  whatsNew: string;
}

export const DEFAULT_NOTE = 'Bug fixes and improvements.';

const LEVELS: Level[] = ['major', 'minor', 'patch'];

const CONSTANTS: Record<AppPlatform, string> = {
  ios: 'IOS_VERSION',
  android: 'ANDROID_VERSION',
};

export const USAGE = `Usage: bun run version:app <ios|android|both> [--dry-run] [--bump patch|minor|major] [--allow-dirty]

Set the next app version from the pending changesets.

The highest bump among the changesets (major, then minor, then patch) applies
to the last released version of each platform. With no changesets that carry a
bump, the release is a patch with the note "${DEFAULT_NOTE}".

An iOS bump also writes CHANGELOG.md under the new version and deletes the
changeset files. An Android-only bump leaves the notes pending.

IOS_VERSION and ANDROID_VERSION in app.config.ts are the EAS runtime versions.
A bump stops OTA updates for builds on the old version. Run this only for a
native release.

Options:
  --dry-run       Print the plan and the What's New text. Change nothing.
  --bump LEVEL    Use patch, minor or major instead of the changesets.
  --allow-dirty   Run with uncommitted changes in the working tree.
  -h, --help      Show this help.`;

const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

type Parts = [number, number, number];

function parts(version: string): Parts | null {
  const match = VERSION.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function compare(a: string, b: string): number {
  const [left, right] = [parts(a), parts(b)];
  if (!left || !right) {
    throw new Error(`Cannot compare '${a}' and '${b}'`);
  }

  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

function increment(version: string, level: Level): string | null {
  const current = parts(version);
  if (!current) {
    return null;
  }

  const [major, minor, patch] = current;
  switch (level) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
  }
}

export function strictVersion(text: string, label: string): string {
  if (!parts(text)) {
    throw new Error(
      `${label} '${text}' is not a valid version. Use MAJOR.MINOR.PATCH with non-negative integers and no leading zeros, for example 1.2.3. The store version and the EAS runtime version cannot carry a pre-release or build part.`,
    );
  }

  return text;
}

export function nextVersion(current: string, level: Level): string {
  const next = increment(strictVersion(current, 'The version'), level);
  if (!next) {
    throw new Error(`Could not ${level} bump ${current}`);
  }

  return next;
}

export function parseLevel(text: string): Level {
  const level = LEVELS.find(candidate => candidate === text);
  if (!level) {
    throw new Error(`--bump must be patch, minor or major, not '${text}'`);
  }

  return level;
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

export function parseArgs(argv: string[]): BumpOptions {
  const { values, positionals } = parseArgv({
    args: argv,
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean' },
      bump: { type: 'string' },
      'allow-dirty': { type: 'boolean' },
    },
  });

  const [platform, extra] = positionals;
  if (extra !== undefined) {
    throw new Error(`Unknown argument '${extra}'`);
  }

  if (platform === undefined) {
    throw new Error('Name the platform: ios, android or both');
  }

  return {
    platforms: parsePlatforms(platform),
    dryRun: values['dry-run'] ?? false,
    bump: values.bump === undefined ? null : parseLevel(values.bump),
  };
}

export function changesetLevel(changesets: Changeset[]): Level | null {
  const types = new Set(
    changesets.flatMap(changeset =>
      changeset.releases.map(release => release.type),
    ),
  );

  return LEVELS.find(level => types.has(level)) ?? null;
}

export function whatsNew(changesets: Changeset[]): string {
  const notes = collectNotes(changesets);
  const lines = BUMP_ORDER.flatMap(bump => notes.get(bump) ?? []);

  return lines.length > 0 ? lines.map(bullet).join('\n') : DEFAULT_NOTE;
}

export function lastRelease(
  tags: string[],
  platform: AppPlatform,
): string | null {
  const prefix = platform === 'android' ? 'android-' : '';

  const versions = tags
    .filter(tag => tag.startsWith(prefix))
    .map(tag => tag.slice(prefix.length))
    .filter(version => parts(version) !== null)
    .sort(compare);

  return versions.at(-1) ?? null;
}

function aheadMessage(
  platform: AppPlatform,
  current: string,
  released: string,
  next: string,
  level: Level,
): string {
  const constant = CONSTANTS[platform];
  const matching = LEVELS.find(
    candidate => increment(released, candidate) === current,
  );

  const lines = [
    `${constant} is ${current}, ahead of the last ${platform} release ${released}.`,
    `A ${level} release makes the next ${platform} version ${next}.`,
    `Set ${constant} to ${next} in app.config.ts.`,
  ];

  if (matching) {
    lines.push(`To ship ${current} as it is, pass --bump ${matching}.`);
  } else if (compare(current, next) > 0) {
    lines.push(`To ship ${current}, add a changeset with a bigger bump.`);
  }

  return lines.join('\n');
}

interface PlanPlatformOptions {
  platform: AppPlatform;
  current: string;
  lastRelease: string | null;
  level: Level;
}

export function planPlatform(input: PlanPlatformOptions): PlatformPlan {
  const constant = CONSTANTS[input.platform];
  const current = strictVersion(input.current, `${constant} in app.config.ts`);
  const released = input.lastRelease ?? current;

  if (compare(current, released) < 0) {
    throw new Error(
      `${constant} is ${current}, behind the last ${input.platform} release ${released}. Set it to ${released} and run again.`,
    );
  }

  const next = nextVersion(released, input.level);
  const ahead = compare(current, released) > 0;

  if (ahead && current !== next) {
    throw new Error(
      aheadMessage(input.platform, current, released, next, input.level),
    );
  }

  return {
    platform: input.platform,
    current,
    lastRelease: input.lastRelease,
    next,
    write: !ahead,
  };
}

export function planBump(input: BumpInput): BumpPlan {
  const fromChangesets = changesetLevel(input.changesets);
  const level = input.options.bump ?? fromChangesets ?? 'patch';

  const plans = input.options.platforms.map(platform =>
    planPlatform({
      platform,
      current: readAppVersion(input.appConfig, platform),
      lastRelease: lastRelease(input.tags, platform),
      level,
    }),
  );

  return {
    plans,
    appConfig: plans.reduce(
      (text, plan) => writeAppVersion(text, plan.platform, plan.next),
      input.appConfig,
    ),
    level,
    changesetLevel: fromChangesets,
    whatsNew: whatsNew(input.changesets),
  };
}

function levelSource(plan: BumpPlan, options: BumpOptions): string {
  if (options.bump) {
    return `--bump ${options.bump}`;
  }

  return plan.changesetLevel
    ? 'the highest changeset'
    : 'no changesets, so a patch release';
}

export function report(plan: BumpPlan, options: BumpOptions): string[] {
  const ios = plan.plans.find(item => item.platform === 'ios');

  const changelogLine = ios
    ? `CHANGELOG.md: ${options.dryRun ? 'would get' : 'gets'} the ${ios.next} entry, and the changeset files ${options.dryRun ? 'would be' : 'are'} deleted.`
    : 'CHANGELOG.md: unchanged. An Android-only release does not consume the changesets.';

  return [
    options.dryRun ? 'Dry run: nothing is written.' : 'App version bump',
    '',
    `Bump: ${plan.level} (${levelSource(plan, options)})`,
    ...plan.plans.map(item => {
      const constant = CONSTANTS[item.platform];
      const action = item.write
        ? `${constant} ${item.current} -> ${item.next}`
        : `${constant} is already ${item.next}`;
      return `${item.platform}: last release ${item.lastRelease ?? 'not tagged'}. ${action}`;
    }),
    changelogLine,
    '',
    `What's New for ${plan.plans.map(item => `${item.platform} ${item.next}`).join(', ')}:`,
    '',
    plan.whatsNew,
    '',
    'Warning: IOS_VERSION and ANDROID_VERSION are the EAS runtime versions.',
    ...plan.plans.map(
      item =>
        `  Builds on ${item.platform} ${item.lastRelease ?? item.current} stop getting OTA updates once ${item.next} ships.`,
    ),
    '  Run this only for a native release.',
  ];
}
