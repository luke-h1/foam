import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import readChangesets from '@changesets/read';
import { runVersionBump } from './workflows/runVersionBump';

const ROOT = join(import.meta.dirname, '..');
const APP_CONFIG_FILE = 'app.config.ts';

function git(...args: string[]): string {
  return execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

runVersionBump(process.argv.slice(2), {
  hasUncommittedChanges: () => git('status', '--porcelain') !== '',
  fetchTags: () => {
    git('fetch', '--tags', '--quiet', 'origin');
  },
  listTags: () => git('tag', '--list').split('\n'),
  readAppConfig: () => readFileSync(join(ROOT, APP_CONFIG_FILE), 'utf8'),
  readChangesets: () => readChangesets(ROOT),
  recordReleaseNotes: version => {
    execFileSync(
      'bun',
      [
        join(import.meta.dirname, 'release-notes.ts'),
        'release',
        '--version',
        version,
      ],
      { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] },
    );
  },
  writeAppConfig: appConfig => {
    writeFileSync(join(ROOT, APP_CONFIG_FILE), appConfig);
  },
  formatReleaseFiles: () => {
    execFileSync(
      join(ROOT, 'node_modules/.bin/oxfmt'),
      ['CHANGELOG.md', APP_CONFIG_FILE],
      { cwd: ROOT, stdio: 'inherit' },
    );
  },
  log: line => console.log(line),
  warn: line => console.error(line),
}).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
