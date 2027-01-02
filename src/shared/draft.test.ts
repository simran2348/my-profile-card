import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_SONG,
  applyDraft,
  draftProblems,
  parseDraft,
  previewProfile,
  resetDraft,
  toDraft,
  type DraftItem,
  type DraftPlayed,
  type ProfileDraft,
} from './draft.ts';
import { SONGS } from './library.ts';
import {
  EditError,
  LIMITS,
  PLACEHOLDER_SLOTS,
  SOCIAL_KINDS,
  parseProfile,
  sampleProfile,
  socialInput,
  type Profile,
  type SocialKind,
} from './profile.ts';

const counter = () => {
  let next = 0;
  return () => `id-${++next}`;
};

/** A card its owner has already filled in, with nothing in its lists. */
const blank = (): Profile => ({
  ...sampleProfile('tester', ''),
  displayName: 'tester',
  items: [],
  socials: [],
  communities: [],
  song: null,
  placeholders: [],
});

const item = (overrides: Partial<DraftItem> = {}): DraftItem => ({
  id: 'new-1',
  kind: 'game',
  name: 'Snoo Run',
  url: 'reddit.com/r/games',
  desc: 'Jump over things.',
  tags: ['Arcade', 'Runner', 'Arcade'],
  preview: '',
  ...overrides,
});

/** The draft of `profile` with some of it changed. */
const edit = (
  profile: Profile,
  change: Partial<ProfileDraft> = {}
): ProfileDraft => ({ ...toDraft(profile), ...change });

const links = (values: Partial<Record<SocialKind, string>>) =>
  SOCIAL_KINDS.map((kind) => ({ kind, value: values[kind] ?? '' }));

void test('a card saved without changes comes back the same', () => {
  const profile = sampleProfile('sam', 'https://i.redd.it/me.png');
  assert.deepEqual(applyDraft(profile, toDraft(profile), counter()), profile);
  // And a draft survives the trip to the server as JSON.
  const draft = toDraft(profile);
  assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(draft))), draft);
});

void test('items are added, renamed, reordered and removed by the list sent', () => {
  const newId = counter();
  let profile = applyDraft(
    blank(),
    edit(blank(), {
      items: [
        item({ id: 'new-a', name: 'A' }),
        item({ id: 'new-b', name: 'B', kind: 'app' }),
        item({ id: 'new-c', name: 'C' }),
      ],
    }),
    newId
  );
  const games = () =>
    profile.items.filter((entry) => entry.kind === 'game').map((i) => i.name);
  assert.deepEqual(games(), ['A', 'C']);
  // New items get real ids; tags are cleaned and links get their https.
  assert.deepEqual(
    profile.items.map((entry) => entry.id),
    ['id-1', 'id-2', 'id-3']
  );
  assert.deepEqual(profile.items[0]?.tags, ['Arcade', 'Runner']);
  assert.equal(profile.items[0]?.url, 'https://reddit.com/r/games');

  const draft = toDraft(profile);
  const [a, b, c] = draft.items;
  assert.ok(a && b && c);
  profile = applyDraft(
    profile,
    { ...draft, items: [{ ...c, name: 'C2' }, b, a] },
    newId
  );
  assert.deepEqual(games(), ['C2', 'A']);
  // An item kept keeps its id.
  assert.equal(profile.items[0]?.id, c.id);
  profile = applyDraft(profile, { ...draft, items: [a] }, newId);
  assert.deepEqual(games(), ['A']);
  // The same id sent twice gets a new one the second time.
  profile = applyDraft(profile, { ...draft, items: [a, a] }, newId);
  assert.notEqual(profile.items[0]?.id, profile.items[1]?.id);
});

void test('a draft that can’t be saved is refused with a readable message', () => {
  const profile = blank();
  const refused = (change: Partial<ProfileDraft>, message: RegExp) =>
    assert.throws(
      () => applyDraft(profile, edit(profile, change), counter()),
      (error: unknown) =>
        error instanceof EditError && message.test(error.message)
    );
  refused({ items: [item({ name: '  ' })] }, /Name: can’t be empty/);
  refused({ items: [item({ url: 'nope' })] }, /Link: use a web address/);
  refused(
    { items: [item({ desc: 'd'.repeat(221) })] },
    /Short summary: it’s 221 characters; the limit is 220/
  );
  refused(
    { items: [item({ tags: ['a', 'b', 'c', 'd', 'e'] })] },
    /5 tags; the limit is 4/
  );
  refused(
    { items: Array.from({ length: 31 }, (_, n) => item({ id: `n${n}` })) },
    /that’s 31; the limit is 30/
  );
  refused({ communities: ['two words'] }, /“two words” isn’t a subreddit name/);
  refused({ banner: 'javascript:1' }, /Banner: upload an image/);
  refused({ song: 'not-a-song' }, /pick a song/);
  // An older card's own song can only be kept if it has one.
  refused({ song: CURRENT_SONG }, /pick a song/);
});

void test('every problem is listed with where it is, for the editor', () => {
  const profile = blank();
  const draft = edit(profile, {
    details: { ...toDraft(profile).details, displayName: ' ', age: '9' },
    items: [item({ id: 'x', name: '', url: 'nope' })],
    socials: links({ website: 'not a site' }),
    communities: ['devvit', 'Devvit'],
  });
  assert.deepEqual(
    draftProblems(draft, profile).map(({ area, field, itemId }) => [
      area,
      field,
      itemId ?? '',
    ]),
    [
      ['details', 'displayName', ''],
      ['details', 'age', ''],
      ['items', 'name', 'x'],
      ['items', 'url', 'x'],
      ['socials', 'website', ''],
      ['communities', 'list', ''],
    ]
  );
  assert.deepEqual(draftProblems(toDraft(profile), profile), []);
});

void test('text over its limit is refused, not cut short', () => {
  const profile = blank();
  const save = (change: Partial<ProfileDraft['details']>) =>
    applyDraft(
      profile,
      edit(profile, {
        details: { ...toDraft(profile).details, ...change },
      }),
      counter()
    );
  const longest = 'x'.repeat(48);
  assert.equal(save({ status: longest }).status, longest);
  assert.equal(save({ status: '   ' }).status, '');
  assert.equal(save({ status: `  ${longest}  ` }).status, longest);
  assert.throws(
    () => save({ status: `${longest}y` }),
    /^Error: Status: it’s 49 characters; the limit is 48\.$/
  );
  assert.throws(() => save({ displayName: 'n'.repeat(41) }), /Display name/);
  assert.throws(() => save({ bio: 'b'.repeat(801) }), /About you/);
  // The About text keeps its line breaks, with at most one empty line.
  assert.equal(
    save({ bio: '  Hi there \n\n\n\nI make  games\r\nand tools  ' }).bio,
    'Hi there\n\nI make games\nand tools'
  );
  assert.equal(save({ bio: 'b'.repeat(800) }).bio, 'b'.repeat(800));
  // An emoji counts as one character.
  assert.equal(save({ status: '🎮'.repeat(48) }).status, '🎮'.repeat(48));
});

void test('user details set age and gender, and empty values hide them', () => {
  const profile = blank();
  const details = {
    displayName: 'Sam',
    status: 'Hello',
    bio: 'Bio',
    age: '21',
    gender: 'Non-binary',
  };
  const saved = applyDraft(profile, edit(profile, { details }), counter());
  assert.equal(saved.age, 21);
  assert.equal(saved.gender, 'Non-binary');
  const hidden = applyDraft(
    saved,
    edit(saved, {
      details: { ...details, age: '', gender: ' ' },
    }),
    counter()
  );
  assert.deepEqual([hidden.age, hidden.gender], [null, '']);
  // Pronouns saved before the field was taken out aren't read any more.
  assert.equal('pronouns' in parseProfile({ pronouns: 'they/them' }), false);
  for (const age of ['9', 'twenty']) {
    assert.throws(
      () =>
        applyDraft(
          saved,
          edit(saved, { details: { ...details, age } }),
          counter()
        ),
      /Age/
    );
  }
});

void test('social links are set all at once; blank ones are left off', () => {
  const newId = counter();
  let profile = applyDraft(
    blank(),
    edit(blank(), {
      socials: links({ twitch: 'streamer', website: 'my.site', github: '  ' }),
    }),
    newId
  );
  assert.deepEqual(
    profile.socials.map((social) => [social.kind, social.url]),
    [
      ['twitch', 'https://www.twitch.tv/streamer'],
      ['website', 'https://my.site/'],
    ]
  );
  const twitchId = profile.socials[0]?.id;
  profile = applyDraft(
    profile,
    edit(profile, { socials: links({ twitch: 'other' }) }),
    newId
  );
  assert.equal(profile.socials.length, 1);
  assert.equal(profile.socials[0]?.id, twitchId);
  const [twitch] = profile.socials;
  assert.ok(twitch);
  assert.equal(socialInput(twitch), 'other');
  assert.throws(
    () =>
      applyDraft(
        profile,
        edit(profile, { socials: links({ x: 'x'.repeat(61) }) }),
        newId
      ),
    /^Error: X: that username is 61 characters/
  );
});

void test('communities keep their ids and icons; new ones are looked up later', () => {
  const newId = counter();
  const icon = 'https://styles.redditmedia.com/t5_1/i.png';
  const start: Profile = {
    ...blank(),
    communities: [{ id: 'c1', name: 'Devvit', desc: '', icon }],
  };
  const saved = applyDraft(
    start,
    edit(start, {
      communities: ['r/gamedev', 'devvit', 'reddit.com/r/webdev/'],
    }),
    newId
  );
  assert.deepEqual(
    saved.communities.map(({ id, name, icon: shown }) => [id, name, shown]),
    [
      ['id-1', 'gamedev', null],
      ['c1', 'Devvit', icon],
      ['id-2', 'webdev', null],
    ]
  );
  assert.throws(
    () =>
      applyDraft(
        start,
        edit(start, {
          communities: Array.from({ length: 13 }, (_, n) => `sub${n}x`),
        }),
        newId
      ),
    /13 subreddits; the limit is 12/
  );
});

void test('songs come from the app’s library, and an older card keeps its own', () => {
  const pick = SONGS[0];
  assert.ok(pick);
  const profile = blank();
  const withSong = applyDraft(
    profile,
    edit(profile, { song: pick.id }),
    counter()
  );
  assert.deepEqual(withSong.song, {
    title: pick.title,
    artist: pick.artist,
    src: pick.file,
  });
  assert.equal(
    applyDraft(withSong, edit(withSong, { song: null }), counter()).song,
    null
  );
  const own = {
    ...blank(),
    song: { title: 'Mine', artist: 'Me', src: 'mine.mp3' },
  };
  assert.equal(toDraft(own).song, CURRENT_SONG);
  assert.deepEqual(applyDraft(own, toDraft(own), counter()).song, own.song);
});

void test('banners are an uploaded picture or nothing', () => {
  const profile = blank();
  const image = applyDraft(
    profile,
    edit(profile, { banner: 'https://i.redd.it/b.gif' }),
    counter()
  );
  assert.deepEqual(image.banner, { src: 'https://i.redd.it/b.gif' });
  assert.equal(
    applyDraft(image, edit(image, { banner: '' }), counter()).banner,
    null
  );
});

void test('parseDraft only reads well-formed drafts', () => {
  const good = JSON.parse(JSON.stringify(toDraft(blank())));
  assert.ok(parseDraft(good));
  assert.equal(parseDraft(null), null);
  assert.equal(parseDraft({ ...good, theme: 'unknown' }), null);
  assert.equal(parseDraft({ ...good, effects: 'yes' }), null);
  assert.equal(parseDraft({ ...good, song: 3 }), null);
  assert.equal(parseDraft({ ...good, items: [{ kind: 'game' }] }), null);
  assert.equal(parseDraft({ ...good, communities: 'devvit' }), null);
  assert.equal(
    parseDraft({ ...good, socials: [{ kind: 'myspace', value: 'me' }] }),
    null
  );
  assert.equal(
    parseDraft({
      ...good,
      socials: [
        { kind: 'x', value: 'a' },
        { kind: 'x', value: 'b' },
      ],
    }),
    null
  );
  assert.equal(
    parseDraft({ ...good, items: Array.from({ length: 101 }, () => item()) }),
    null
  );
});

void test('the preview shows a draft as it is typed, without refusing anything', () => {
  const profile = blank();
  const draft = edit(profile, {
    details: {
      ...toDraft(profile).details,
      displayName: '',
      status: 'x'.repeat(60),
    },
    avatar: '',
    items: [item({ id: 'new-9', name: '', kind: 'tool' })],
    socials: links({ github: 'octo', website: 'not a site' }),
    communities: ['r/devvit', 'game dev'],
  });
  const shown = previewProfile(profile, draft, {
    redditAvatar: 'https://i.redd.it/snoovatar/avatars/me.png',
    icons: new Map([['devvit', 'https://styles.redditmedia.com/t5_1/i.png']]),
  });
  assert.equal(shown.displayName, 'tester');
  assert.equal(shown.status.length, 48);
  assert.equal(shown.avatar, 'https://i.redd.it/snoovatar/avatars/me.png');
  assert.deepEqual(
    shown.items.map((entry) => [entry.id, entry.name]),
    [['new-9', 'New tool']]
  );
  // Only usable links show; a bad one waits until it's fixed.
  assert.deepEqual(
    shown.socials.map((social) => social.kind),
    ['github']
  );
  assert.deepEqual(
    shown.communities.map((community) => [community.name, community.icon]),
    [['devvit', 'https://styles.redditmedia.com/t5_1/i.png']]
  );
  // What the preview builds is a card the themes can draw.
  assert.deepEqual(
    parseProfile(JSON.parse(JSON.stringify(shown))).items[0]?.name,
    'New tool'
  );
});

void test('a new card saves with its placeholders until each part is filled in', () => {
  const profile = sampleProfile('sam', '');
  const draft = toDraft(profile);
  // An empty display name is fine while it still shows its placeholder.
  assert.deepEqual(draftProblems(draft, profile), []);
  const saved = applyDraft(
    profile,
    {
      ...draft,
      details: { ...draft.details, status: 'Shipping things' },
      socials: links({ github: 'octo' }),
      placeholders: draft.placeholders.filter(
        (slot) => slot !== 'status' && slot !== 'socials'
      ),
    },
    counter()
  );
  assert.equal(saved.status, 'Shipping things');
  assert.deepEqual(saved.placeholders, [
    'displayName',
    'tags',
    'bio',
    'hobbies',
    'communities',
  ]);
  // A slot that's been filled in is dropped even if the draft still marks it.
  const filled = applyDraft(
    profile,
    { ...draft, details: { ...draft.details, bio: 'Hi there' } },
    counter()
  );
  assert.ok(!filled.placeholders.includes('bio'));
  // Once the name's placeholder is gone, the name can't be left empty.
  assert.deepEqual(
    draftProblems(
      { ...draft, placeholders: draft.placeholders.slice(1) },
      profile
    ).map((problem) => problem.field),
    ['displayName']
  );
});

void test('the preview keeps a placeholder name empty, for the card to fill', () => {
  const profile = sampleProfile('sam', '');
  const shown = previewProfile(profile, toDraft(profile), {
    redditAvatar: '',
    icons: new Map(),
  });
  assert.equal(shown.displayName, '');
  assert.deepEqual(shown.placeholders, [...PLACEHOLDER_SLOTS]);
});

void test('Reset puts every part back to its placeholder but keeps the look', () => {
  const profile = { ...blank(), theme: 'holo' as const, effects: false };
  const draft = edit(profile, {
    details: { ...toDraft(profile).details, status: 'Hello', age: '30' },
    hobbies: ['Chess'],
    items: [item()],
    played: [{ id: 'g1', name: 'Hades', cover: '', rating: 5 }],
    socials: links({ github: 'octo' }),
    communities: ['devvit'],
    showCommunities: false,
    banner: 'https://i.redd.it/banner.png',
    photos: ['https://i.redd.it/photo.png'],
    gallery: true,
  });
  const reset = resetDraft(draft);
  assert.deepEqual([reset.photos, reset.gallery], [[], false]);
  assert.deepEqual(reset.played, []);
  assert.equal(reset.showCommunities, true);
  assert.equal(reset.theme, 'holo');
  assert.equal(reset.effects, false);
  assert.deepEqual(reset.placeholders, [...PLACEHOLDER_SLOTS]);
  assert.deepEqual(reset.hobbies, []);
  assert.equal(reset.song, 'neo-synthwave');
  assert.deepEqual(
    [reset.items, reset.communities, reset.avatar, reset.banner],
    [[], [], '', '']
  );
  assert.ok(Object.values(reset.details).every((value) => value === ''));
  assert.ok(reset.socials.every((link) => link.value === ''));
  assert.deepEqual(draftProblems(reset, profile), []);
});

void test('a Reddit avatar opens in the editor as "use my Reddit avatar"', () => {
  const snoo = 'https://i.redd.it/snoovatar/avatars/me.png';
  assert.equal(toDraft(sampleProfile('sam', snoo)).avatar, '');
  assert.equal(
    toDraft(sampleProfile('sam', 'https://i.redd.it/upload.png')).avatar,
    'https://i.redd.it/upload.png'
  );
});

void test('hobbies are saved cleaned, checked, and read back', () => {
  const profile = blank();
  const saved = applyDraft(
    profile,
    edit(profile, { hobbies: ['  Chess ', 'Synth   wave'] }),
    counter()
  );
  assert.deepEqual(saved.hobbies, ['Chess', 'Synth wave']);
  assert.deepEqual(toDraft(saved).hobbies, ['Chess', 'Synth wave']);
  // Too many, or one too long, can't be saved.
  const many = edit(profile, { hobbies: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] });
  assert.deepEqual(
    draftProblems(many, profile).map((problem) => problem.field),
    ['hobbies']
  );
  const draft = edit(profile, { hobbies: ['Chess'] });
  assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(draft)))?.hobbies, [
    'Chess',
  ]);
  // An editor opened before hobbies existed sends none.
  const { hobbies: _, ...older } = draft;
  assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(older)))?.hobbies, []);
  assert.equal(parseDraft({ ...draft, hobbies: [3] }), null);
});

void test('the DM setting is saved, checked, previewed and reset', () => {
  const profile = blank();
  const dm = { mode: 'closedNote' as const, message: '  Back   in June ' };
  const saved = applyDraft(profile, edit(profile, { dm }), counter());
  assert.deepEqual(saved.dm, { mode: 'closedNote', message: 'Back in June' });
  assert.deepEqual(toDraft(saved).dm, saved.dm);
  // Line breaks stay, with at most one empty line between paragraphs.
  const lines = {
    mode: 'open' as const,
    message: ' Hi!  \r\n\n\n\n Read my posts first.\n',
  };
  assert.equal(
    applyDraft(profile, edit(profile, { dm: lines }), counter()).dm.message,
    'Hi!\n\nRead my posts first.'
  );
  // A long note with paragraphs fits; one character over the limit doesn't.
  const note = Array.from({ length: 10 }, () => 'y'.repeat(76)).join('\n\n');
  assert.equal(note.length, 778);
  assert.deepEqual(
    draftProblems(
      edit(profile, { dm: { mode: 'open', message: note } }),
      profile
    ),
    []
  );
  const long = edit(profile, {
    dm: { mode: 'open', message: 'x'.repeat(LIMITS.dm + 1) },
  });
  assert.deepEqual(
    draftProblems(long, profile).map((problem) => problem.area),
    ['dms']
  );
  assert.throws(() => applyDraft(profile, long, counter()), /DM message/);
  assert.deepEqual(
    previewProfile(profile, edit(profile, { dm }), {
      redditAvatar: '',
      icons: new Map(),
    }).dm,
    { mode: 'closedNote', message: 'Back in June' }
  );
  // A draft from before the DM button reads as open; a broken one not at all.
  const { dm: _dropped, ...old } = toDraft(profile);
  assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(old)))?.dm, {
    mode: 'open',
    message: '',
  });
  assert.equal(parseDraft({ ...toDraft(profile), dm: { mode: 'x' } }), null);
  assert.deepEqual(resetDraft(edit(profile, { dm })).dm, {
    mode: 'open',
    message: '',
  });
});

void test('the gallery needs a photo to be on, and keeps its photos when off', () => {
  const profile = blank();
  const photo = (n: number) => `https://i.redd.it/photo-${n}.gif`;
  const empty = draftProblems(edit(profile, { gallery: true }), profile);
  assert.deepEqual(
    empty.map((problem) => [problem.area, problem.message]),
    [['gallery', 'Add at least one photo, or turn the gallery off.']]
  );
  const tooMany = draftProblems(
    edit(profile, { photos: [1, 2, 3, 4, 5, 6].map(photo) }),
    profile
  );
  assert.equal(tooMany[0]?.area, 'gallery');
  const bad = draftProblems(edit(profile, { photos: ['nope'] }), profile);
  assert.equal(bad[0]?.label, 'Gallery · Photo 1');

  const on = applyDraft(
    profile,
    edit(profile, { gallery: true, photos: [photo(2), photo(1), photo(2)] }),
    counter()
  );
  assert.deepEqual([on.gallery, on.photos], [true, [photo(2), photo(1)]]);
  const off = applyDraft(on, edit(on, { gallery: false }), counter());
  assert.deepEqual([off.gallery, off.photos], [false, [photo(2), photo(1)]]);
  assert.deepEqual(toDraft(off).photos, [photo(2), photo(1)]);
  const shown = previewProfile(on, edit(on, { photos: [photo(3)] }), {
    redditAvatar: '',
    icons: new Map(),
  });
  assert.deepEqual(shown.photos, [photo(3)]);
});

void test('the communities can be hidden, and an older editor still saves', () => {
  const profile = blank();
  const hidden = applyDraft(
    profile,
    edit(profile, { communities: ['devvit'], showCommunities: false }),
    counter()
  );
  assert.equal(hidden.showCommunities, false);
  assert.equal(hidden.communities[0]?.name, 'devvit');
  assert.equal(toDraft(hidden).showCommunities, false);

  // A draft from before the gallery and the switch reads with both at rest.
  const older = JSON.parse(JSON.stringify(toDraft(profile)));
  delete older.photos;
  delete older.gallery;
  delete older.showCommunities;
  const read = parseDraft(older);
  assert.deepEqual(
    [read?.photos, read?.gallery, read?.showCommunities],
    [[], false, true]
  );
  const good = JSON.parse(JSON.stringify(toDraft(profile)));
  assert.equal(parseDraft({ ...good, gallery: 'yes' }), null);
  assert.equal(parseDraft({ ...good, photos: [3] }), null);
  assert.equal(parseDraft({ ...good, showCommunities: 1 }), null);
});

const played = (overrides: Partial<DraftPlayed> = {}): DraftPlayed => ({
  id: 'new-game-1',
  name: 'Grand Theft Auto V',
  cover: '',
  rating: 4.5,
  ...overrides,
});

void test('played games are saved with ids and ratings, and must be rated', () => {
  const profile = blank();
  const saved = applyDraft(
    profile,
    edit(profile, {
      played: [
        played(),
        played({
          id: 'new-game-2',
          name: ' Celeste ',
          cover: 'https://i.redd.it/c.gif',
          rating: 5,
        }),
      ],
    }),
    counter()
  );
  assert.deepEqual(saved.played, [
    { id: 'id-1', name: 'Grand Theft Auto V', cover: '', rating: 4.5 },
    {
      id: 'id-2',
      name: 'Celeste',
      cover: 'https://i.redd.it/c.gif',
      rating: 5,
    },
  ]);
  // Kept games keep their ids; the list sent sets the order.
  const again = applyDraft(
    saved,
    edit(saved, { played: [...toDraft(saved).played].reverse() }),
    counter()
  );
  assert.deepEqual(
    again.played.map((game) => game.id),
    ['id-2', 'id-1']
  );

  const unrated = draftProblems(
    edit(profile, { played: [played({ name: '', rating: 0 })] }),
    profile
  );
  assert.deepEqual(
    unrated.map((problem) => [problem.area, problem.itemId, problem.label]),
    [
      ['played', 'new-game-1', 'New game · Name'],
      ['played', 'new-game-1', 'New game · Rating'],
    ]
  );
  assert.throws(
    () =>
      applyDraft(
        profile,
        edit(profile, { played: [played({ rating: 3.3 })] }),
        counter()
      ),
    EditError
  );
  const tooMany = draftProblems(
    edit(profile, {
      played: Array.from({ length: LIMITS.played + 1 }, (_, n) =>
        played({ id: `g${n}` })
      ),
    }),
    profile
  );
  assert.equal(tooMany[0]?.label, 'Games played');

  // The preview shows a game being added before it's named or rated.
  const shown = previewProfile(
    profile,
    edit(profile, { played: [played({ name: '', rating: 0 })] }),
    { redditAvatar: '', icons: new Map() }
  );
  assert.deepEqual(shown.played, [
    { id: 'new-game-1', name: 'New game', cover: '', rating: 0 },
  ]);

  // An editor from before played games sends none; a broken list is refused.
  const older = JSON.parse(JSON.stringify(toDraft(profile)));
  delete older.played;
  assert.deepEqual(parseDraft(older)?.played, []);
  assert.equal(
    parseDraft({ ...older, played: [{ id: 'g', name: 'x' }] }),
    null
  );
});
