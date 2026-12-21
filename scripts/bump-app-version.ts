import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import readChangesets from '@changesets/read';
import { parseArgs, planBump, report, USAGE } from './workflows/appVersionBump';

const APP_CONFIG = 'app.config.ts';

function gitTags(cwd: string): string[] {
  return execFileSync('git', ['tag', '--list'], { cwd, encoding: 'utf8' })
    .split('\n')
    .map(tag => tag.trim())
    .filter(Boolean);
}

async function main(argv: string[], cwd: string): Promise<void> {
  if (argv.some(arg => arg === '-h' || arg === '--help')) {
    console.log(USAGE);
    return;
  }

  const options = parseArgs(argv);
  const appConfigPath = join(cwd, APP_CONFIG);

  const plan = planBump({
    options,
    appConfig: readFileSync(appConfigPath, 'utf8'),
    changesets: await readChangesets(cwd),
    tags: gitTags(cwd),
  });

  const ios = plan.plans.find(item => item.platform === 'ios');

  if (!options.dryRun) {
    writeFileSync(appConfigPath, plan.appConfig);
  }

  if (!options.dryRun && ios) {
    execFileSync(
      'bun',
      [
        join(import.meta.dirname, 'release-notes.ts'),
        'release',
        '--version',
        ios.next,
      ],
      { cwd, stdio: ['ignore', 'ignore', 'inherit'] },
    );
  }

  for (const line of report(plan, options)) {
    console.log(line);
  }
}

main(process.argv.slice(2), process.cwd()).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
