import {
  formatBullet,
  groupNotesByBumpLevel,
  type NotesByBumpLevel,
} from '../scripts/workflows/changesetNotes';

describe('groupNotesByBumpLevel', () => {
  test('no changesets', () => {
    expect(groupNotesByBumpLevel([])).toEqual<NotesByBumpLevel>(new Map());
  });

  test('groups the notes by bump, in the order given', () => {
    expect(
      groupNotesByBumpLevel([
        {
          id: 'a',
          summary: 'First fix.',
          releases: [{ name: 'foam', type: 'patch' }],
        },
        {
          id: 'b',
          summary: 'Feature.',
          releases: [{ name: 'foam', type: 'minor' }],
        },
        {
          id: 'c',
          summary: 'Second fix.',
          releases: [{ name: 'foam', type: 'patch' }],
        },
        {
          id: 'd',
          summary: 'Breaking.',
          releases: [{ name: 'foam', type: 'major' }],
        },
      ]),
    ).toEqual<NotesByBumpLevel>(
      new Map([
        ['patch', ['First fix.', 'Second fix.']],
        ['minor', ['Feature.']],
        ['major', ['Breaking.']],
      ]),
    );
  });

  test('a summary with space around it', () => {
    expect(
      groupNotesByBumpLevel([
        {
          id: 'a',
          summary: '\n  Fix.  \n',
          releases: [{ name: 'foam', type: 'patch' }],
        },
      ]),
    ).toEqual<NotesByBumpLevel>(new Map([['patch', ['Fix.']]]));
  });

  test('a blank summary', () => {
    expect(
      groupNotesByBumpLevel([
        {
          id: 'a',
          summary: '  \n',
          releases: [{ name: 'foam', type: 'patch' }],
        },
      ]),
    ).toEqual<NotesByBumpLevel>(new Map());
  });

  test('a release with no bump', () => {
    expect(
      groupNotesByBumpLevel([
        {
          id: 'a',
          summary: 'Internal.',
          releases: [{ name: 'foam', type: 'none' }],
        },
      ]),
    ).toEqual<NotesByBumpLevel>(new Map());
  });

  test('an empty changeset', () => {
    expect(
      groupNotesByBumpLevel([{ id: 'a', summary: 'Internal.', releases: [] }]),
    ).toEqual<NotesByBumpLevel>(new Map());
  });
});

describe('formatBullet', () => {
  test('one line', () => {
    expect(formatBullet('Fix.')).toEqual('- Fix.');
  });

  test('an empty summary', () => {
    expect(formatBullet('')).toEqual('- ');
  });

  test('two paragraphs indent the text and keep the blank line empty', () => {
    expect(formatBullet('Fix.\n\nMore.')).toEqual('- Fix.\n\n  More.');
  });
});
