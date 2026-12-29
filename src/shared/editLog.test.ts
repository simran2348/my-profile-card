import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  describeChanges,
  isGif,
  logStamp,
  splitLog,
  type LogLine,
  type LogSection,
} from './editLog.ts';
import {
  sampleProfile,
  type Item,
  type PlayedGame,
  type Profile,
} from './profile.ts';

const fresh = (): Profile => sampleProfile('sam', '');

const item = (id: string, change: Partial<Item> = {}): Item => ({
  id,
  kind: 'app',
  name: `App ${id}`,
  desc: '',
  tags: [],
  url: '',
  preview: '',
  ...change,
});

/** A section's lines as "Label: text" strings, for easy reading. */
const read = (sections: LogSection[]) =>
  Object.fromEntries(
    sections.map((section) => [
      section.title,
      section.lines.map((entry: LogLine) =>
        [
          entry.sub ? '  ' : '',
          entry.label,
          entry.text && `: ${entry.text}`,
          entry.url && ` <${entry.url}>`,
          entry.quote && ` “${entry.quote}”`,
          entry.picture && ` [${entry.picture.gif ? 'gif' : 'image'}]`,
        ].join('')
      ),
    ])
  );

void test('a save that only changes the look adds nothing to the log', () => {
  const before = fresh();
  assert.deepEqual(describeChanges(before, before), []);
  assert.deepEqual(
    describeChanges(before, { ...before, theme: 'arcade', effects: false }),
    []
  );
});

void test('a new Snoo fetched from Reddit adds nothing to the log', () => {
  const before: Profile = {
    ...fresh(),
    avatar: 'https://i.redd.it/snoovatar/avatars/old.png',
  };
  const newSnoo = {
    ...before,
    avatar: 'https://i.redd.it/snoovatar/avatars/new.png',
  };
  assert.deepEqual(describeChanges(before, newSnoo), []);
  // No Snoo any more, so the card shows a letter: still Reddit's doing.
  assert.deepEqual(describeChanges(before, { ...before, avatar: '' }), []);
});

void test('the first save logs everything typed, section by section', () => {
  const before = fresh();
  const after: Profile = {
    ...before,
    displayName: 'Sam',
    status: 'Shipping a game',
    bio: 'I make Reddit games.',
    age: 27,
    gender: 'Woman',
    hobbies: ['Chess', 'Synthwave'],
    avatar: 'https://i.redd.it/me.png',
    banner: { src: 'https://i.redd.it/sky.gif' },
    dm: {
      mode: 'closedNote',
      message: 'Read my posts first.\n\nNo spam, please.',
    },
    socials: [
      {
        id: 's1',
        kind: 'github',
        handle: 'sam',
        url: 'https://github.com/sam',
      },
    ],
    communities: [{ id: 'c1', name: 'gamedev', desc: 'Weekly jams', icon: '' }],
    items: [
      item('i1', {
        name: 'Snake Party',
        url: 'https://reddit.com/r/snake',
        desc: 'A snake game.',
        tags: ['arcade', 'multiplayer'],
        preview: 'https://i.redd.it/snake.gif?width=600',
      }),
      item('i2', { kind: 'tool', name: 'Mod Helper' }),
    ],
  };
  assert.deepEqual(read(describeChanges(before, after)), {
    'About you': [
      'Display name: Sam',
      'Status: Shipping a game',
      'About “I make Reddit games.”',
      'Age: 27',
      'Gender: Woman',
      'Hobbies: Chess, Synthwave',
    ],
    Pictures: ['Avatar: new picture [image]', 'Banner: new GIF [gif]'],
    DMs: [
      'Setting: closed, with a message',
      'DM message “Read my posts first.\n\nNo spam, please.”',
    ],
    Links: ['Added GitHub: sam <https://github.com/sam>'],
    'Communities I moderate': ['Added: r/gamedev · Weekly jams'],
    Projects: [
      'Added app: Snake Party',
      '  Link <https://reddit.com/r/snake>',
      '  Summary “A snake game.”',
      '  Tags: arcade, multiplayer',
      '  Preview: new GIF [gif]',
      'Added tool: Mod Helper',
    ],
  });
});

void test('later saves log only what changed, and what was removed', () => {
  const before: Profile = {
    ...fresh(),
    displayName: 'Sam',
    status: 'Old status',
    hobbies: ['Chess'],
    avatar: 'https://i.redd.it/me.png',
    banner: { src: 'https://i.redd.it/sky.png' },
    socials: [
      {
        id: 's1',
        kind: 'github',
        handle: 'sam',
        url: 'https://github.com/sam',
      },
      { id: 's2', kind: 'x', handle: 'sam_x', url: 'https://x.com/sam_x' },
    ],
    communities: [{ id: 'c1', name: 'gamedev', desc: '', icon: null }],
    items: [
      item('i1', { tags: ['old'], url: 'https://a.example' }),
      item('i2', { name: 'Gone' }),
      item('i3', { name: 'Same' }),
    ],
  };
  const after: Profile = {
    ...before,
    status: '',
    hobbies: [],
    // Back to the Reddit avatar; it's Reddit's own picture, so none is posted.
    avatar: 'https://i.redd.it/snoovatar/avatars/sam.png',
    banner: null,
    socials: [before.socials[0]!],
    // Reddit's icon lookup isn't the owner's words.
    communities: [
      { id: 'c1', name: 'gamedev', desc: '', icon: 'https://x/i.png' },
    ],
    items: [
      item('i1', { tags: ['new'], url: 'https://a.example' }),
      item('i3', { name: 'Same' }),
    ],
  };
  assert.deepEqual(read(describeChanges(before, after)), {
    'About you': ['Status: removed', 'Hobbies: removed'],
    Pictures: ['Avatar: their Reddit avatar', 'Banner: removed'],
    Links: ['Removed X: sam_x'],
    Projects: ['Changed: App i1', '  Tags: new', 'Removed app: Gone'],
  });
});

void test('a renamed project, or one that is now a game, says so', () => {
  const before: Profile = { ...fresh(), items: [item('i1'), item('i2')] };
  const after: Profile = {
    ...before,
    items: [item('i1', { name: 'Better name' }), item('i2', { kind: 'game' })],
  };
  assert.deepEqual(read(describeChanges(before, after)), {
    Projects: [
      'Changed: Better name (was App i1)',
      'Changed: App i2',
      '  Type: game (was app)',
    ],
  });
});

const game = (id: string, change: Partial<PlayedGame> = {}): PlayedGame => ({
  id,
  name: `Game ${id}`,
  cover: '',
  rating: 4,
  ...change,
});

void test('played games log their rating and cover, and what changed', () => {
  const before: Profile = {
    ...fresh(),
    played: [
      game('g1'),
      game('g2', { name: 'Gone' }),
      game('g3', { cover: 'https://i.redd.it/c.png' }),
    ],
  };
  const after: Profile = {
    ...before,
    played: [
      game('g1', { name: 'GTA V', rating: 4.5 }),
      game('g3'),
      game('g4', {
        name: 'Celeste',
        rating: 5,
        cover: 'https://i.redd.it/c.gif',
      }),
      game('g5', { name: 'Hades', rating: 0.5 }),
    ],
  };
  assert.deepEqual(read(describeChanges(before, after)), {
    'Games played': [
      'Added: Celeste, 5 / 5 stars',
      '  Cover: new GIF [gif]',
      'Added: Hades, 0.5 / 5 stars',
      'Changed: GTA V (was Game g1)',
      '  Rating: 4.5 / 5 stars (was 4)',
      'Changed: Game g3',
      '  Cover: removed',
      'Removed: Gone',
    ],
  });
  // Moving games around changes nothing anyone reads.
  assert.deepEqual(
    describeChanges(after, { ...after, played: [...after.played].reverse() }),
    []
  );
});

void test('GIFs are told apart from still pictures by their ending', () => {
  assert.equal(isGif('https://i.redd.it/a.gif'), true);
  assert.equal(isGif('https://i.redd.it/a.GIF?width=300'), true);
  assert.equal(isGif('https://i.redd.it/a.png'), false);
  assert.equal(isGif('https://i.redd.it/gif.png'), false);
  assert.equal(isGif('not a link'), false);
});

void test('a big save is split into parts that fit in comments', () => {
  const before = fresh();
  const many = Array.from({ length: 30 }, (_, n) =>
    item(`i${n}`, {
      name: `App ${n}`,
      desc: 'x'.repeat(220),
      tags: ['one', 'two'],
      url: `https://reddit.com/r/app${n}`,
      preview: `https://i.redd.it/p${n}.gif`,
    })
  );
  const parts = splitLog(describeChanges(before, { ...before, items: many }));
  assert.ok(parts.length >= 2);
  for (const part of parts) {
    const lines = part.flatMap((section) => section.lines);
    const words = lines.reduce(
      (sum, entry) =>
        sum +
        entry.label.length +
        entry.text.length +
        entry.url.length +
        entry.quote.length +
        (entry.picture?.url.length ?? 0),
      0
    );
    // Well inside Reddit's 10,000 characters, links and all.
    assert.ok(words < 7000);
    // Each part starts at an app's name, never in the middle of its details.
    assert.equal(lines[0]?.sub, false);
  }
  assert.equal(parts[0]?.[0]?.title, 'Projects');
  assert.equal(parts[1]?.[0]?.title, 'Projects (continued)');
  // Nothing is lost on the way.
  assert.equal(parts.flat().flatMap((section) => section.lines).length, 30 * 5);
  // A small save stays in one comment.
  const one = splitLog(describeChanges(before, { ...before, status: 'Hi' }));
  assert.equal(one.length, 1);
});

void test('log times read the same everywhere, in UTC', () => {
  assert.equal(
    logStamp(new Date(Date.UTC(2026, 11, 27, 14, 5))),
    'Sun, 27 Dec 2026 · 14:05 UTC'
  );
  assert.equal(
    logStamp(new Date(Date.UTC(2026, 2, 5, 9, 0))),
    'Thu, 5 Mar 2026 · 09:00 UTC'
  );
});

void test('the gallery is logged: on or off, each new photo, removals and order', () => {
  const before = fresh();
  const a = 'https://i.redd.it/a.png';
  const b = 'https://i.redd.it/b.gif';
  const c = 'https://i.redd.it/c.png';
  const on = { ...before, gallery: true, photos: [a, b] };
  assert.deepEqual(read(describeChanges(before, on)), {
    Gallery: [
      'Gallery: on, in place of hobbies, links and song',
      'Added photo: new picture [image]',
      'Added photo: new GIF [gif]',
    ],
  });
  const later = { ...on, photos: [c, b] };
  assert.deepEqual(read(describeChanges(on, later)), {
    Gallery: ['Added photo: new picture [image]', 'Removed: 1 photo'],
  });
  assert.deepEqual(read(describeChanges(on, { ...on, photos: [b, a] })), {
    Gallery: ['Photo order: changed'],
  });
  assert.deepEqual(read(describeChanges(on, { ...on, gallery: false })), {
    Gallery: ['Gallery: off'],
  });
});

void test('hiding or showing the communities is logged', () => {
  const before = fresh();
  assert.deepEqual(
    read(describeChanges(before, { ...before, showCommunities: false })),
    { 'Communities I moderate': ['On the card: hidden'] }
  );
});
