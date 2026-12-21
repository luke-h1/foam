import { USAGE } from '../scripts/workflows/appVersionBump';
import type { Changeset } from '../scripts/workflows/changesetNotes';
import {
  runVersionBump,
  type VersionBumpPorts,
} from '../scripts/workflows/runVersionBump';

const APP_CONFIG = `const IOS_VERSION = '1.0.16';
const ANDROID_VERSION = '1.0.0';
`;

const IOS_BUMPED_APP_CONFIG = `const IOS_VERSION = '1.0.17';
const ANDROID_VERSION = '1.0.0';
`;

type FailablePort = Exclude<keyof VersionBumpPorts, 'log' | 'warn'>;

class FakePorts implements VersionBumpPorts {
  dirty = false;
  failing: FailablePort | null = null;
  recordedVersions: string[] = [];
  writtenAppConfigs: string[] = [];
  formatCount = 0;
  logLines: string[] = [];
  warnings: string[] = [];

  private failIf(port: FailablePort) {
    if (this.failing === port) {
      throw new Error(`${port} failed`);
    }
  }

  hasUncommittedChanges = () => {
    this.failIf('hasUncommittedChanges');
    return this.dirty;
  };

  fetchTags = () => {
    this.failIf('fetchTags');
  };

  listTags = () => {
    this.failIf('listTags');
    return ['1.0.16', 'android-1.0.0'];
  };

  readAppConfig = () => {
    this.failIf('readAppConfig');
    return APP_CONFIG;
  };

  readChangesets = async (): Promise<Changeset[]> => {
    this.failIf('readChangesets');
    return [
      {
        id: 'a',
        summary: 'Fix.',
        releases: [{ name: 'foam', type: 'patch' }],
      },
    ];
  };

  recordReleaseNotes = (version: string) => {
    this.failIf('recordReleaseNotes');
    this.recordedVersions.push(version);
  };

  writeAppConfig = (appConfig: string) => {
    this.failIf('writeAppConfig');
    this.writtenAppConfigs.push(appConfig);
  };

  formatReleaseFiles = () => {
    this.failIf('formatReleaseFiles');
    this.formatCount += 1;
  };

  log = (line: string) => {
    this.logLines.push(line);
  };

  warn = (line: string) => {
    this.warnings.push(line);
  };
}

function sideEffects(ports: FakePorts) {
  return {
    recordedVersions: ports.recordedVersions,
    writtenAppConfigs: ports.writtenAppConfigs,
    formatCount: ports.formatCount,
  };
}

const NO_SIDE_EFFECTS = {
  recordedVersions: [],
  writtenAppConfigs: [],
  formatCount: 0,
};

describe('runVersionBump', () => {
  test.each(['-h', '--help'])('%s prints the usage only', async flag => {
    const ports = new FakePorts();
    ports.dirty = true;

    await runVersionBump(['web', flag], ports);

    expect(ports.logLines).toEqual([USAGE]);

    expect(sideEffects(ports)).toEqual(NO_SIDE_EFFECTS);
  });

  test('bad arguments stop before anything changes', async () => {
    const ports = new FakePorts();

    await expect(runVersionBump([], ports)).rejects.toThrow(
      new Error('Name the platform: ios, android or both'),
    );

    expect(sideEffects(ports)).toEqual(NO_SIDE_EFFECTS);
  });

  test('an iOS bump records the notes, writes and formats', async () => {
    const ports = new FakePorts();

    await runVersionBump(['ios'], ports);

    expect(sideEffects(ports)).toEqual({
      recordedVersions: ['1.0.17'],
      writtenAppConfigs: [IOS_BUMPED_APP_CONFIG],
      formatCount: 1,
    });

    expect(ports.logLines[0]).toEqual('App version bump');

    expect(ports.warnings).toEqual([]);
  });

  test('an Android bump leaves the notes pending', async () => {
    const ports = new FakePorts();

    await runVersionBump(['android'], ports);

    expect(sideEffects(ports)).toEqual({
      recordedVersions: [],
      writtenAppConfigs: [
        `const IOS_VERSION = '1.0.16';
const ANDROID_VERSION = '1.0.1';
`,
      ],
      formatCount: 1,
    });
  });

  test('a dry run changes nothing', async () => {
    const ports = new FakePorts();

    await runVersionBump(['ios', '--dry-run'], ports);

    expect(sideEffects(ports)).toEqual(NO_SIDE_EFFECTS);

    expect(ports.logLines[0]).toEqual('Dry run: nothing is written.');
  });

  test('uncommitted changes stop the bump', async () => {
    const ports = new FakePorts();
    ports.dirty = true;

    await expect(runVersionBump(['ios'], ports)).rejects.toThrow(
      new Error(
        'The working tree has uncommitted changes. Commit them, or pass --allow-dirty.',
      ),
    );

    expect(sideEffects(ports)).toEqual(NO_SIDE_EFFECTS);
  });

  test('--allow-dirty runs with uncommitted changes', async () => {
    const ports = new FakePorts();
    ports.dirty = true;

    await runVersionBump(['ios', '--allow-dirty'], ports);

    expect(ports.writtenAppConfigs).toEqual([IOS_BUMPED_APP_CONFIG]);
  });

  test('a failed tag fetch stops a real run before it writes anything', async () => {
    const ports = new FakePorts();
    ports.failing = 'fetchTags';

    await expect(runVersionBump(['ios'], ports)).rejects.toThrow(
      'Could not fetch tags from origin, so the last release is unknown.',
    );

    expect(sideEffects(ports)).toEqual(NO_SIDE_EFFECTS);
  });

  test('a failed tag fetch in a dry run warns and plans from the local tags', async () => {
    const ports = new FakePorts();
    ports.failing = 'fetchTags';

    await runVersionBump(['ios', '--dry-run'], ports);

    expect(ports.warnings).toEqual([
      'Could not fetch tags from origin. The plan uses the local tags.',
    ]);

    expect(sideEffects(ports)).toEqual(NO_SIDE_EFFECTS);
  });

  test.each<FailablePort>([
    'hasUncommittedChanges',
    'readAppConfig',
    'readChangesets',
    'listTags',
    'writeAppConfig',
  ])('%s failing leaves everything unwritten', async port => {
    const ports = new FakePorts();
    ports.failing = port;

    await expect(runVersionBump(['ios'], ports)).rejects.toThrow(
      new Error(`${port} failed`),
    );

    expect(sideEffects(ports)).toEqual(NO_SIDE_EFFECTS);
  });

  test('recordReleaseNotes failing keeps the written version', async () => {
    const ports = new FakePorts();
    ports.failing = 'recordReleaseNotes';

    await expect(runVersionBump(['ios'], ports)).rejects.toThrow(
      new Error('recordReleaseNotes failed'),
    );

    expect(sideEffects(ports)).toEqual({
      recordedVersions: [],
      writtenAppConfigs: [IOS_BUMPED_APP_CONFIG],
      formatCount: 0,
    });
  });

  test('formatReleaseFiles failing keeps the written files and reports nothing', async () => {
    const ports = new FakePorts();
    ports.failing = 'formatReleaseFiles';

    await expect(runVersionBump(['ios'], ports)).rejects.toThrow(
      new Error('formatReleaseFiles failed'),
    );

    expect(sideEffects(ports)).toEqual({
      recordedVersions: ['1.0.17'],
      writtenAppConfigs: [IOS_BUMPED_APP_CONFIG],
      formatCount: 0,
    });

    expect(ports.logLines).toEqual([]);
  });
});
