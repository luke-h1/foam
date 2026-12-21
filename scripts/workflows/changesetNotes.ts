import type readChangesets from '@changesets/read';

export type Changeset = Awaited<ReturnType<typeof readChangesets>>[number];
type ReleaseType = Changeset['releases'][number]['type'];
export type BumpLevel = Exclude<ReleaseType, 'none'>;
export type NotesByBumpLevel = Map<BumpLevel, string[]>;

export const BUMP_LEVELS_HIGHEST_FIRST: BumpLevel[] = [
  'major',
  'minor',
  'patch',
];

export function groupNotesByBumpLevel(
  changesets: Changeset[],
): NotesByBumpLevel {
  const notesByBumpLevel: NotesByBumpLevel = new Map();
  for (const changeset of changesets) {
    const summary = changeset.summary.trim();
    if (!summary) {
      continue;
    }
    for (const release of changeset.releases) {
      if (release.type === 'none') {
        continue;
      }
      const notes = notesByBumpLevel.get(release.type) ?? [];
      notes.push(summary);
      notesByBumpLevel.set(release.type, notes);
    }
  }
  return notesByBumpLevel;
}

export function formatBullet(summary: string): string {
  const [first, ...rest] = summary.split('\n');
  return [`- ${first}`, ...rest.map(line => (line ? `  ${line}` : ''))].join(
    '\n',
  );
}
