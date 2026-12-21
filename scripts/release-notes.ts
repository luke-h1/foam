import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import readChangesets from '@changesets/read';
import {
  BUMP_LEVELS_HIGHEST_FIRST,
  type BumpLevel,
  formatBullet,
  groupNotesByBumpLevel,
  type NotesByBumpLevel,
} from './workflows/changesetNotes';

const CHANGESET_DIR = '.changeset';
const DEFAULT_CHANGELOG = 'CHANGELOG.md';
const NO_CHANGES = 'This release has no user-facing changes.';

const BUMP_HEADINGS: Record<BumpLevel, string> = {
  major: 'Breaking changes',
  minor: 'New',
  patch: 'Fixed',
};

function flag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index === -1) {
    return undefined;
  }
  const value = args[index + 1];
  if (value === undefined || value.startsWith('--')) {
    throw new Error(`${name} needs a value`);
  }
  return value;
}

function levelFlag(args: string[]): number {
  const level = Number(flag(args, '--level') ?? '3');
  if (!Number.isInteger(level) || level < 1) {
    throw new Error('--level must be a positive integer');
  }
  return level;
}

function requiredFlag(args: string[], name: string): string {
  const value = flag(args, name);
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function renderNotes(notes: NotesByBumpLevel, level: number): string {
  const heading = '#'.repeat(level);
  return BUMP_LEVELS_HIGHEST_FIRST.filter(bump => notes.has(bump))
    .map(bump =>
      [
        `${heading} ${BUMP_HEADINGS[bump]}`,
        '',
        ...(notes.get(bump) ?? []).map(formatBullet),
      ].join('\n'),
    )
    .join('\n\n');
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function sectionPattern(version: string): RegExp {
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^## ${escaped}(?: - .*)?$`, 'm');
}

interface Section {
  start: number;
  end: number;
  headingEnd: number;
}

function findSection(changelog: string, version: string): Section | null {
  const match = sectionPattern(version).exec(changelog);
  if (!match) {
    return null;
  }
  const start = match.index;
  const headingEnd = start + match[0].length;
  const next = changelog.slice(headingEnd).search(/^## /m);
  const end = next === -1 ? changelog.length : headingEnd + next;
  return { start, end, headingEnd };
}

function insertSection(changelog: string, section: string): string {
  const firstSection = changelog.search(/^## /m);
  if (firstSection === -1) {
    return `${changelog.trimEnd()}\n\n${section}\n`;
  }
  return `${changelog.slice(0, firstSection)}${section}\n\n${changelog.slice(firstSection)}`;
}

function appendToSection(
  changelog: string,
  existing: Section,
  body: string,
): string {
  const current = changelog.slice(existing.start, existing.end).trimEnd();
  const merged = current.endsWith(NO_CHANGES)
    ? `${current.slice(0, -NO_CHANGES.length).trimEnd()}\n\n${body}`
    : `${current}\n\n${body}`;
  return `${changelog.slice(0, existing.start)}${merged}\n\n${changelog.slice(existing.end).trimStart()}`;
}

async function pending(args: string[]): Promise<void> {
  const notes = groupNotesByBumpLevel(await readChangesets(process.cwd()));
  const rendered = renderNotes(notes, levelFlag(args));
  console.log(
    rendered || 'No release notes are waiting since the last release.',
  );
}

async function release(args: string[]): Promise<void> {
  const version = requiredFlag(args, '--version');
  const date = flag(args, '--date') ?? today();
  const changelogPath = flag(args, '--changelog') ?? DEFAULT_CHANGELOG;
  const changesets = await readChangesets(process.cwd());
  const body = renderNotes(groupNotesByBumpLevel(changesets), 3);

  const changelog = readFileSync(changelogPath, 'utf8');
  const existing = findSection(changelog, version);
  let updated: string;
  if (existing && body) {
    updated = appendToSection(changelog, existing, body);
  } else if (existing) {
    updated = changelog;
  } else {
    updated = insertSection(
      changelog,
      `## ${version} - ${date}\n\n${body || NO_CHANGES}`,
    );
  }
  writeFileSync(changelogPath, updated);

  for (const changeset of changesets) {
    rmSync(join(CHANGESET_DIR, `${changeset.id}.md`));
  }

  const section = findSection(updated, version);
  console.log(
    section ? updated.slice(section.headingEnd, section.end).trim() : '',
  );
}

function show(args: string[]): void {
  const version = requiredFlag(args, '--version');
  const changelogPath = flag(args, '--changelog') ?? DEFAULT_CHANGELOG;
  const changelog = readFileSync(changelogPath, 'utf8');
  const section = findSection(changelog, version);
  if (!section) {
    throw new Error(`${changelogPath} has no section for ${version}`);
  }
  console.log(changelog.slice(section.headingEnd, section.end).trim());
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case 'pending':
      await pending(args);
      return;
    case 'release':
      await release(args);
      return;
    case 'show':
      show(args);
      return;
    default:
      throw new Error(
        'Usage: bun scripts/release-notes.ts <pending [--level 3] | release --version <version> [--date YYYY-MM-DD] [--changelog path] | show --version <version> [--changelog path]>',
      );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
