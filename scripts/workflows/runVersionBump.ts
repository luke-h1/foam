import {
  formatBumpReport,
  parseBumpArgs,
  planBump,
  USAGE,
} from './appVersionBump';
import type { Changeset } from './changesetNotes';

export interface VersionBumpPorts {
  hasUncommittedChanges: () => boolean;
  fetchTags: () => void;
  listTags: () => string[];
  readAppConfig: () => string;
  readChangesets: () => Promise<Changeset[]>;
  recordReleaseNotes: (version: string) => void;
  writeAppConfig: (appConfig: string) => void;
  formatReleaseFiles: () => void;
  log: (line: string) => void;
  warn: (line: string) => void;
}

export async function runVersionBump(
  argv: string[],
  ports: VersionBumpPorts,
): Promise<void> {
  if (argv.some(arg => arg === '-h' || arg === '--help')) {
    ports.log(USAGE);
    return;
  }

  const options = parseBumpArgs(argv);
  if (!options.allowDirty && ports.hasUncommittedChanges()) {
    throw new Error(
      'The working tree has uncommitted changes. Commit them, or pass --allow-dirty.',
    );
  }

  try {
    ports.fetchTags();
  } catch (error) {
    if (!options.dryRun) {
      throw new Error(
        'Could not fetch tags from origin, so the last release is unknown. Fix the connection and run again, or use --dry-run to plan from the local tags.',
        { cause: error },
      );
    }

    ports.warn(
      'Could not fetch tags from origin. The plan uses the local tags.',
    );
  }

  const plan = planBump({
    options,
    appConfig: ports.readAppConfig(),
    changesets: await ports.readChangesets(),
    tags: ports.listTags(),
  });

  if (!options.dryRun) {
    ports.writeAppConfig(plan.updatedAppConfig);

    if (plan.changelogVersion) {
      ports.recordReleaseNotes(plan.changelogVersion);
    }

    ports.formatReleaseFiles();
  }

  for (const line of formatBumpReport(plan, options)) {
    ports.log(line);
  }
}
