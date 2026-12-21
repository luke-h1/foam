import type readChangesets from '@changesets/read';

export type Changeset = Awaited<ReturnType<typeof readChangesets>>[number];
export type Bump = Changeset['releases'][number]['type'];
export type Notes = Map<Bump, string[]>;

export const BUMP_ORDER: Bump[] = ['major', 'minor', 'patch'];

export function collectNotes(changesets: Changeset[]): Notes {
  const notes: Notes = new Map();
  for (const changeset of changesets) {
    const summary = changeset.summary.trim();
    if (!summary) {
      continue;
    }
    for (const release of changeset.releases) {
      if (release.type === 'none') {
        continue;
      }
      const list = notes.get(release.type) ?? [];
      list.push(summary);
      notes.set(release.type, list);
    }
  }
  return notes;
}

export function bullet(summary: string): string {
  const [first, ...rest] = summary.split('\n');
  return [`- ${first}`, ...rest.map(line => (line ? `  ${line}` : ''))].join(
    '\n',
  );
}
