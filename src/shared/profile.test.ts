/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  applyCommunityLookups,
  cleanCommunityIcon,
  communitiesToLookUp,
  cleanPostTitle,
  cleanAudioSrc,
  isRedditAvatar,
  EditError,
  applyEdit,
  cleanSubreddit,
  cleanUrl,
  parseEdit,
  parseProfile,
  sampleProfile,
  socialInput,
  socialLink,
  splitCommunities,
  statusProblem,
  SOCIAL_KINDS,
  type SocialKind,
  type ItemInput,
  type Profile,
} from './profile.ts';
import { SONGS } from './library.ts';

const counter = () => {
  let next = 0;
  return () => `id-${++next}`;
};

const blank = (): Profile =>
  applyEdit(sampleProfile('tester', ''), { op: 'clearAll' }, counter());

const input = (overrides: Partial<ItemInput> = {}): ItemInput => ({
  kind: 'game',
  name: 'Snoo Run',
  desc: 'Jump over things.',
  tags: 'Arcade, Runner, Arcade',
  url: 'reddit.com/r/games',
  preview: '',
  ...overrides,
});

void test('parseProfile fills in defaults for missing or broken data', () => {
  const profile = parseProfile({
    theme: 'nope',
    items: [{ id: 'x' }],
    username: 'u/sam',
  });
  assert.equal(profile.theme, 'nitro');
  assert.equal(profile.username, 'sam');
  assert.equal(profile.displayName, 'sam');
  assert.deepEqual(profile.items, []);
  assert.equal(profile.song, null);
  assert.deepEqual(parseProfile(null).socials, []);
});

void test('items saved with a short line load without it', () => {
  const profile = parseProfile({
    items: [
      {
        id: 'g1',
        kind: 'game',
        name: 'Snoo Run',
        sub: 'Runner · 1 player',
        desc: 'Jump over things.',
      },
    ],
  });
  assert.deepEqual(profile.items, [
    {
      id: 'g1',
      kind: 'game',
      name: 'Snoo Run',
      desc: 'Jump over things.',
      tags: [],
      url: '',
      preview: '',
    },
  ]);
});

void test('parseProfile keeps a sample profile intact', () => {
  const sample = sampleProfile('tester', 'https://i.redd.it/a.png');
  assert.deepEqual(parseProfile(JSON.parse(JSON.stringify(sample))), sample);
  assert.ok(sample.items.some((item) => item.kind === 'game'));
});

void test('cleanUrl only allows web links', () => {
  assert.equal(cleanUrl('example.com/x'), 'https://example.com/x');
  assert.equal(cleanUrl('javascript:alert(1)'), '');
  assert.equal(cleanUrl('not a link'), '');
  assert.equal(cleanUrl('http://example.com'), 'http://example.com/');
});

void test('cleanSubreddit accepts the common ways of writing a subreddit', () => {
  assert.equal(cleanSubreddit('r/devvit'), 'devvit');
  assert.equal(cleanSubreddit('/r/devvit/'), 'devvit');
  assert.equal(cleanSubreddit('https://www.reddit.com/r/devvit'), 'devvit');
  assert.equal(cleanSubreddit('devvit'), 'devvit');
  assert.equal(cleanSubreddit('no spaces allowed'), '');
});

void test('socialLink builds profile links from handles', () => {
  assert.deepEqual(socialLink('github', '@octocat'), {
    handle: 'octocat',
    url: 'https://github.com/octocat',
  });
  assert.deepEqual(socialLink('youtube', 'https://youtube.com/@chan'), {
    handle: 'chan',
    url: 'https://youtube.com/@chan',
  });
  assert.deepEqual(socialLink('discord', 'name'), { handle: 'name', url: '' });
  assert.equal(socialLink('website', 'my.site').url, 'https://my.site/');
  assert.equal(socialLink('website', 'my.site').handle, 'my.site');
  assert.deepEqual(socialLink('spotify', 'myname'), {
    handle: 'myname',
    url: 'https://open.spotify.com/user/myname',
  });
});

void test('a Spotify link is named by what it points to, not its id', () => {
  assert.deepEqual(
    socialLink(
      'spotify',
      'https://open.spotify.com/artist/4Z8W4fKeB5YxbusRsdQVPb?si=abc'
    ),
    {
      handle: 'artist',
      url: 'https://open.spotify.com/artist/4Z8W4fKeB5YxbusRsdQVPb?si=abc',
    }
  );
  assert.equal(
    socialLink(
      'spotify',
      'open.spotify.com/intl-de/playlist/37i9dQZF1DXcBWIGoYBM5M'
    ).handle,
    'playlist'
  );
  assert.equal(
    socialLink('spotify', 'https://open.spotify.com/user/readable_name').handle,
    'readable_name'
  );
});

void test('an older card keeps its Bluesky link as a website', () => {
  const profile = parseProfile({
    socials: [
      {
        id: 'b',
        kind: 'bluesky',
        handle: 'me.bsky.social',
        url: 'https://bsky.app/profile/me.bsky.social',
      },
      { id: 'z', kind: 'myspace', handle: 'me', url: 'https://myspace.com/me' },
    ],
  });
  assert.deepEqual(profile.socials, [
    {
      id: 'b',
      kind: 'website',
      handle: 'me.bsky.social',
      url: 'https://bsky.app/profile/me.bsky.social',
    },
  ]);
});

void test('items can be added, updated, moved and removed', () => {
  const newId = counter();
  let profile = blank();
  profile = applyEdit(
    profile,
    { op: 'addItem', item: input({ name: 'A' }) },
    newId
  );
  profile = applyEdit(
    profile,
    { op: 'addItem', item: input({ name: 'B', kind: 'app' }) },
    newId
  );
  profile = applyEdit(
    profile,
    { op: 'addItem', item: input({ name: 'C' }) },
    newId
  );
  const games = () =>
    profile.items.filter((item) => item.kind === 'game').map((i) => i.name);
  assert.deepEqual(games(), ['A', 'C']);
  assert.deepEqual(profile.items[0]?.tags, ['Arcade', 'Runner']);
  assert.equal(profile.items[0]?.url, 'https://reddit.com/r/games');

  const c = profile.items.find((item) => item.name === 'C');
  assert.ok(c);
  profile = applyEdit(profile, { op: 'moveItem', id: c.id, to: 'top' }, newId);
  assert.deepEqual(games(), ['C', 'A']);
  profile = applyEdit(profile, { op: 'moveItem', id: c.id, to: 'down' }, newId);
  assert.deepEqual(games(), ['A', 'C']);

  profile = applyEdit(
    profile,
    { op: 'updateItem', id: c.id, item: input({ name: 'C2' }) },
    newId
  );
  assert.deepEqual(games(), ['A', 'C2']);
  profile = applyEdit(profile, { op: 'removeItem', id: c.id }, newId);
  assert.deepEqual(games(), ['A']);
});

void test('bad edits are refused with a readable message', () => {
  const profile = blank();
  assert.throws(
    () =>
      applyEdit(
        profile,
        { op: 'addItem', item: input({ name: '  ' }) },
        counter()
      ),
    EditError
  );
  assert.throws(
    () =>
      applyEdit(
        profile,
        { op: 'addItem', item: input({ url: 'nope' }) },
        counter()
      ),
    /web address/
  );
  assert.throws(
    () => applyEdit(profile, { op: 'removeItem', id: 'missing' }, counter()),
    EditError
  );
  assert.throws(
    () =>
      applyEdit(
        profile,
        { op: 'addCommunities', names: ['two words'] },
        counter()
      ),
    /subreddit name/
  );
});

void test('several subreddits are added at once, each only once', () => {
  const newId = counter();
  assert.deepEqual(
    splitCommunities(' r/Devvit, gamedev,,reddit.com/r/webdev/ '),
    ['r/Devvit', 'gamedev', 'reddit.com/r/webdev/']
  );
  let profile = applyEdit(
    blank(),
    { op: 'addCommunities', names: splitCommunities('r/Devvit, gamedev') },
    newId
  );
  assert.deepEqual(
    profile.communities.map((community) => community.name),
    ['Devvit', 'gamedev']
  );
  // Ones already on the card, or typed twice, are skipped.
  profile = applyEdit(
    profile,
    { op: 'addCommunities', names: ['devvit', 'webdev', 'r/WebDev'] },
    newId
  );
  assert.deepEqual(
    profile.communities.map((community) => community.name),
    ['Devvit', 'gamedev', 'webdev']
  );
  assert.throws(
    () =>
      applyEdit(profile, { op: 'addCommunities', names: ['devvit'] }, newId),
    /r\/devvit is already/
  );
  assert.throws(
    () =>
      applyEdit(
        profile,
        { op: 'addCommunities', names: ['devvit', 'webdev'] },
        newId
      ),
    /all on your card/
  );
  // One bad name stops the whole lot, and says which.
  assert.throws(
    () =>
      applyEdit(
        profile,
        { op: 'addCommunities', names: ['reactjs', 'game dev'] },
        newId
      ),
    /“game dev” isn’t a subreddit name/
  );
  assert.equal(profile.communities.length, 3);
  const many = Array.from({ length: 10 }, (_, n) => `sub${n}x`);
  assert.throws(
    () => applyEdit(profile, { op: 'addCommunities', names: many }, newId),
    /room for 9 more/
  );
  assert.equal(parseEdit({ op: 'addCommunities', names: 'devvit' }), null);
});

void test('the social links form sets every site at once; blank ones are left off', () => {
  const newId = counter();
  const links = (values: Partial<Record<SocialKind, string>>) =>
    SOCIAL_KINDS.map((kind) => ({ kind, value: values[kind] ?? '' }));
  let profile = applyEdit(
    blank(),
    {
      op: 'socials',
      links: links({ twitch: 'streamer', website: 'my.site', github: '  ' }),
    },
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
  profile = applyEdit(
    profile,
    { op: 'socials', links: links({ twitch: 'other' }) },
    newId
  );
  assert.equal(profile.socials.length, 1);
  assert.equal(profile.socials[0]?.id, twitchId);
  const [twitch] = profile.socials;
  assert.ok(twitch);
  assert.equal(socialInput(twitch), 'other');
  assert.equal(
    socialInput({
      id: 'a',
      kind: 'github',
      handle: 'me',
      url: 'https://gist.github.com/me',
    }),
    'https://gist.github.com/me'
  );
  assert.throws(
    () =>
      applyEdit(
        profile,
        { op: 'socials', links: links({ website: 'not a site' }) },
        newId
      ),
    /Website/
  );
  assert.ok(parseEdit({ op: 'socials', links: links({ x: 'me' }) }));
  assert.equal(
    parseEdit({ op: 'socials', links: [{ kind: 'myspace', value: 'me' }] }),
    null
  );
  assert.equal(
    parseEdit({
      op: 'socials',
      links: [
        { kind: 'x', value: 'a' },
        { kind: 'x', value: 'b' },
      ],
    }),
    null
  );
});

void test('songs come from the app’s library', () => {
  const newId = counter();
  const pick = SONGS[0];
  assert.ok(pick);
  const withSong = applyEdit(blank(), { op: 'song', songId: pick.id }, newId);
  assert.deepEqual(withSong.song, {
    title: pick.title,
    artist: pick.artist,
    src: pick.file,
  });
  assert.throws(
    () => applyEdit(blank(), { op: 'song', songId: 'not-a-song' }, newId),
    /Pick a song/
  );
  assert.equal(
    applyEdit(withSong, { op: 'song', songId: null }, newId).song,
    null
  );
  assert.equal(parseEdit({ op: 'song', songId: 3 }), null);
});

void test('every library song is in public/audio, and new cards get one', () => {
  const ids = new Set(SONGS.map((song) => song.id));
  assert.equal(ids.size, SONGS.length);
  for (const song of SONGS) {
    assert.ok(
      existsSync(`public/audio/${song.file}`),
      `missing public/audio/${song.file}`
    );
  }
  assert.ok(sampleProfile('someone', '').song?.src);
});

void test('a bundled song shows its library title and artist', () => {
  const stored = {
    title: 'The Magic Box',
    artist: 'Eric Matyas · soundimage.org',
    src: 'holo-the-magic-box.m4a',
  };
  assert.deepEqual(parseProfile({ song: stored }).song, {
    title: 'The Magic Box',
    artist: 'Eric Matyas',
    src: 'holo-the-magic-box.m4a',
  });
  const other = { title: 'Mine', artist: 'Me', src: 'mine.mp3' };
  assert.deepEqual(parseProfile({ song: other }).song, other);
});

void test('a status over 48 characters is refused, not cut short', () => {
  const newId = counter();
  const details = {
    displayName: 'Sam',
    bio: '',
    pronouns: '',
    age: '',
    gender: '',
  };
  const withStatus = (status: string) =>
    applyEdit(blank(), { op: 'details', ...details, status }, newId).status;
  const longest = 'x'.repeat(48);
  assert.equal(withStatus(longest), longest);
  assert.equal(withStatus('   '), '');
  assert.equal(withStatus(`  ${longest}  `), longest);
  assert.throws(() => withStatus(`${longest}y`), /up to 48 characters/);
  assert.equal(statusProblem('a   b'), null);
  assert.equal(statusProblem(undefined), null);
});

void test('cleanPostTitle trims and keeps one line', () => {
  assert.equal(cleanPostTitle('  My   card \n here '), 'My card here');
  assert.equal(cleanPostTitle('   '), '');
  assert.equal(cleanPostTitle(42), '');
});

void test('parseEdit rejects unknown or incomplete requests', () => {
  assert.equal(parseEdit({ op: 'dropTables' }), null);
  assert.equal(parseEdit({ op: 'removeItem' }), null);
  assert.equal(parseEdit({ op: 'look', theme: 'unknown' }), null);
  assert.deepEqual(parseEdit({ op: 'look', theme: 'vinyl', effects: false }), {
    op: 'look',
    theme: 'vinyl',
    effects: false,
    nitroEffect: 'starfall',
  });
  assert.deepEqual(parseEdit({ op: 'removeItem', id: 'abc' }), {
    op: 'removeItem',
    id: 'abc',
  });
});

void test('user details set pronouns, age and gender, and empty values hide them', () => {
  const newId = counter();
  const details = {
    displayName: 'Sam',
    status: 'Hello',
    bio: 'Bio',
    pronouns: 'they/them',
    age: '21',
    gender: 'Non-binary',
  };
  const profile = applyEdit(blank(), { op: 'details', ...details }, newId);
  assert.equal(profile.pronouns, 'they/them');
  assert.equal(profile.age, 21);
  assert.equal(profile.gender, 'Non-binary');
  const hidden = applyEdit(
    profile,
    { op: 'details', ...details, pronouns: ' ', age: '', gender: '' },
    newId
  );
  assert.deepEqual(
    [hidden.pronouns, hidden.age, hidden.gender],
    ['', null, '']
  );
  assert.throws(
    () => applyEdit(profile, { op: 'details', ...details, age: '9' }, newId),
    /Age/
  );
  assert.throws(
    () =>
      applyEdit(profile, { op: 'details', ...details, age: 'twenty' }, newId),
    /Age/
  );
  assert.equal(parseProfile({ age: 200 }).age, null);
  assert.equal(parseProfile({ age: '30' }).age, 30);
});

void test('banners are an uploaded image or GIF, and can be removed', () => {
  const newId = counter();
  const image = applyEdit(
    blank(),
    { op: 'banner', banner: 'https://i.redd.it/b.gif' },
    newId
  );
  assert.deepEqual(image.banner, { src: 'https://i.redd.it/b.gif' });
  assert.throws(
    () => applyEdit(image, { op: 'banner', banner: '' }, newId),
    /Upload/
  );
  assert.equal(
    applyEdit(image, { op: 'banner', banner: null }, newId).banner,
    null
  );
  assert.equal(parseEdit({ op: 'banner', banner: { src: 'x' } }), null);
  assert.equal(parseProfile({ banner: { src: 'javascript:1' } }).banner, null);
  // Cards saved before: image banners stay, video banners are dropped.
  assert.deepEqual(
    parseProfile({ banner: { kind: 'image', src: 'https://i.redd.it/b.gif' } })
      .banner,
    { src: 'https://i.redd.it/b.gif' }
  );
  assert.equal(
    parseProfile({ banner: { kind: 'video', src: 'intro.mp4' } }).banner,
    null
  );
});

void test('isRedditAvatar spots snoovatars, not uploads', () => {
  assert.equal(
    isRedditAvatar('https://i.redd.it/snoovatar/avatars/abc-123.png'),
    true
  );
  assert.equal(
    isRedditAvatar(
      'https://preview.redd.it/snoovatar/avatars/abc-headshot.png'
    ),
    true
  );
  assert.equal(isRedditAvatar('https://i.redd.it/abc123.png'), false);
  assert.equal(
    isRedditAvatar('https://example.com/i.redd.it/snoovatar/x.png'),
    false
  );
  assert.equal(isRedditAvatar(''), false);
});

void test('cleanAudioSrc takes a file name or a full link only', () => {
  assert.equal(cleanAudioSrc('my song.mp3'), 'my song.mp3');
  assert.equal(
    cleanAudioSrc('https://example.com/a.mp3'),
    'https://example.com/a.mp3'
  );
  assert.equal(cleanAudioSrc('song.flac'), '');
  assert.equal(cleanAudioSrc('example.com/a.mp3'), '');
  assert.equal(cleanAudioSrc('javascript:alert(1)'), '');
});

void test('subreddit icons only come from Reddit’s own image hosts', () => {
  assert.equal(
    cleanCommunityIcon(
      'https://styles.redditmedia.com/t5_1/styles/communityIcon_a.png?width=256&amp;s=x'
    ),
    'https://styles.redditmedia.com/t5_1/styles/communityIcon_a.png?width=256&s=x'
  );
  assert.equal(
    cleanCommunityIcon('https://b.thumbs.redditmedia.com/icon.png'),
    'https://b.thumbs.redditmedia.com/icon.png'
  );
  assert.equal(cleanCommunityIcon('https://evil.example/icon.png'), '');
  assert.equal(cleanCommunityIcon('https://notredditmedia.com/i.png'), '');
  assert.equal(cleanCommunityIcon('http://styles.redditmedia.com/i.png'), '');
  assert.equal(cleanCommunityIcon(42), '');
});

void test('a new community is looked up once, then keeps its icon', () => {
  const added = applyEdit(
    blank(),
    { op: 'addCommunities', names: ['r/devvit'] },
    counter()
  );
  const [community] = added.communities;
  assert.equal(community?.icon, null);
  assert.equal(communitiesToLookUp(added).length, 1);

  const found = new Map([
    [
      community?.id ?? '',
      { name: 'Devvit', icon: 'https://styles.redditmedia.com/t5_1/i.png' },
    ],
  ]);
  const looked = applyCommunityLookups(added, found);
  assert.equal(looked.communities[0]?.name, 'Devvit');
  assert.equal(
    looked.communities[0]?.icon,
    'https://styles.redditmedia.com/t5_1/i.png'
  );
  assert.equal(communitiesToLookUp(looked).length, 0);

  // Stored and read back, the icon survives; a looked-up "none" stays ''.
  const none = applyCommunityLookups(
    added,
    new Map([[community?.id ?? '', { name: 'devvit', icon: '' }]])
  );
  assert.equal(
    parseProfile(JSON.parse(JSON.stringify(looked))).communities[0]?.icon,
    looked.communities[0]?.icon
  );
  assert.equal(
    parseProfile(JSON.parse(JSON.stringify(none))).communities[0]?.icon,
    ''
  );
  // Older cards stored no icon at all: those still need a look-up.
  assert.equal(
    parseProfile({ communities: [{ id: 'a', name: 'devvit', desc: '' }] })
      .communities[0]?.icon,
    null
  );
});
