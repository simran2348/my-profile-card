/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  PLACEHOLDER_SLOTS,
  applyCommunityLookups,
  applyFreshPictures,
  compactNumber,
  joinedLabel,
  parseProfileResponse,
  showsRedditStats,
  fitsContent,
  dmLink,
  dmNote,
  initialOf,
  keptPlaceholders,
  showsPlaceholder,
  shownProfile,
  cleanCommunityIcon,
  communitiesToLookUp,
  communityListProblem,
  cleanPostTitle,
  cleanText,
  cleanAudioSrc,
  isRedditAvatar,
  usesRedditAvatar,
  cleanSubreddit,
  cleanUrl,
  parseProfile,
  sampleProfile,
  socialInput,
  socialLink,
  splitCommunities,
  itemProblems,
  socialProblem,
  textLength,
  type DmMode,
  type Profile,
} from './profile.ts';
import { SONGS } from './library.ts';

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
});

void test('a new card starts with placeholders, its Reddit avatar and Neo Synthwave', () => {
  const sample = sampleProfile('tester', 'https://i.redd.it/a.png');
  assert.equal(sample.avatar, 'https://i.redd.it/a.png');
  assert.equal(sample.song?.title, 'Neo Synthwave');
  assert.deepEqual(
    [sample.items, sample.socials, sample.communities],
    [[], [], []]
  );
  assert.deepEqual(sample.placeholders, [...PLACEHOLDER_SLOTS]);
  const shown = shownProfile(sample);
  assert.deepEqual(
    [shown.displayName, shown.status, shown.bio],
    ['[Display Name]', '[Status]', '[About Text]']
  );
  for (const slot of PLACEHOLDER_SLOTS) {
    assert.ok(showsPlaceholder(sample, slot), slot);
  }
});

void test('a card saved before placeholders existed shows none', () => {
  const old = parseProfile({ displayName: '', username: 'old', status: '' });
  assert.deepEqual(old.placeholders, []);
  assert.equal(old.displayName, 'old');
  assert.equal(shownProfile(old).status, '');
});

void test('a filled-in part stops showing its placeholder', () => {
  const sample = sampleProfile('tester', '');
  const filled = { ...sample, status: 'Busy', age: 30 };
  assert.ok(!showsPlaceholder(filled, 'status'));
  assert.ok(!showsPlaceholder(filled, 'tags'));
  assert.deepEqual(keptPlaceholders(filled), [
    'displayName',
    'bio',
    'socials',
    'communities',
  ]);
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

void test('a typed list of subreddits is split on commas and checked', () => {
  assert.deepEqual(
    splitCommunities(' r/Devvit, gamedev,,reddit.com/r/webdev/ '),
    ['r/Devvit', 'gamedev', 'reddit.com/r/webdev/']
  );
  assert.equal(communityListProblem(['r/Devvit', 'gamedev']), null);
  assert.match(
    communityListProblem(['devvit', 'game dev']) ?? '',
    /“game dev” isn’t a subreddit name/
  );
  assert.match(
    communityListProblem(['devvit', 'r/Devvit']) ?? '',
    /r\/Devvit is on the list twice/
  );
  assert.match(
    communityListProblem(Array.from({ length: 13 }, (_, n) => `sub${n}x`)) ??
      '',
    /13 subreddits; the limit is 12/
  );
});

void test('a social link shows in its box as it was typed', () => {
  assert.equal(
    socialInput({
      id: 'a',
      kind: 'twitch',
      handle: 'other',
      url: 'https://www.twitch.tv/other',
    }),
    'other'
  );
  assert.equal(
    socialInput({
      id: 'a',
      kind: 'github',
      handle: 'me',
      url: 'https://gist.github.com/me',
    }),
    'https://gist.github.com/me'
  );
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

void test('an emoji counts as one character and is never cut in half', () => {
  const games = '🎮'.repeat(48);
  assert.equal(textLength(games), 48);
  assert.equal(textLength('  a   b  '), 3);
  assert.equal(cleanText(`${games}🎮`, 48), games);
});

void test('items, tags and social links are checked the same way', () => {
  const ok = { name: 'Snoo Run', url: '', desc: '', tags: 'puzzle, cozy' };
  assert.deepEqual(itemProblems(ok), {});
  assert.deepEqual(Object.keys(itemProblems({ ...ok, name: 'n'.repeat(41) })), [
    'name',
  ]);
  assert.match(
    itemProblems({ ...ok, desc: 'd'.repeat(221) }).desc ?? '',
    /221 characters; the limit is 220/
  );
  assert.match(
    itemProblems({ ...ok, tags: 'a, b, c, d, e' }).tags ?? '',
    /5 tags; the limit is 4/
  );
  assert.deepEqual(itemProblems({ ...ok, tags: 'a, b, c, d, a' }), {});
  assert.match(
    itemProblems({ ...ok, tags: `cozy, ${'t'.repeat(19)}` }).tags ?? '',
    /is 19 characters; each tag can be up to 18/
  );
  assert.match(itemProblems({ ...ok, url: 'nope' }).url ?? '', /web address/);
  // Tags from the editor come as a list.
  assert.match(
    itemProblems({ ...ok, tags: ['a', 'b', 'c', 'd', 'e'] }).tags ?? '',
    /5 tags/
  );

  assert.equal(socialProblem('github', ''), null);
  assert.equal(socialProblem('github', `@${'u'.repeat(60)}`), null);
  assert.match(
    socialProblem('github', 'u'.repeat(61)) ?? '',
    /username is 61 characters; the limit is 60/
  );
  assert.match(
    socialProblem('website', `mysite.com/${'p'.repeat(500)}`) ?? '',
    /the limit is 500/
  );
});

void test('cleanPostTitle trims and keeps one line', () => {
  assert.equal(cleanPostTitle('  My   card \n here '), 'My card here');
  assert.equal(cleanPostTitle('   '), '');
  assert.equal(cleanPostTitle(42), '');
});

void test('a stored age is read only when it’s in range', () => {
  assert.equal(parseProfile({ age: 200 }).age, null);
  assert.equal(parseProfile({ age: '30' }).age, 30);
});

void test('stored banners are read as pictures only', () => {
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
  const added: Profile = {
    ...blank(),
    communities: [{ id: 'c1', name: 'devvit', desc: '', icon: null }],
  };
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

void test('a refresh picks up a new Snoo and new community icons', () => {
  const oldSnoo = 'https://i.redd.it/snoovatar/avatars/old.png';
  const newSnoo = 'https://i.redd.it/snoovatar/avatars/new.png';
  const card: Profile = {
    ...blank(),
    avatar: oldSnoo,
    communities: [
      {
        id: 'c1',
        name: 'devvit',
        desc: '',
        icon: 'https://styles.redditmedia.com/t5_1/old.png',
      },
      { id: 'c2', name: 'gamedev', desc: '', icon: '' },
    ],
  };
  assert.ok(usesRedditAvatar(oldSnoo));
  assert.ok(usesRedditAvatar(''));
  assert.ok(!usesRedditAvatar('https://i.redd.it/me.png'));

  const fresh = applyFreshPictures(
    card,
    newSnoo,
    new Map([['c1', 'https://styles.redditmedia.com/t5_1/new.png']])
  );
  assert.equal(fresh.avatar, newSnoo);
  assert.equal(
    fresh.communities[0]?.icon,
    'https://styles.redditmedia.com/t5_1/new.png'
  );
  // Not looked up this time (Reddit couldn't be asked): kept as saved.
  assert.equal(fresh.communities[1]?.icon, '');

  // The owner's Reddit picture is no longer a Snoo: the card shows the letter.
  assert.equal(applyFreshPictures(card, '', new Map()).avatar, '');
  // Reddit couldn't be asked: the saved Snoo stays.
  assert.equal(applyFreshPictures(card, null, new Map()).avatar, oldSnoo);
  // A picture the owner chose is never replaced.
  const chosen = { ...card, avatar: 'https://i.redd.it/me.png' };
  assert.equal(
    applyFreshPictures(chosen, newSnoo, new Map()).avatar,
    chosen.avatar
  );
  // A community icon from anywhere else isn't kept.
  assert.equal(
    applyFreshPictures(
      card,
      null,
      new Map([['c1', 'https://evil.example/i.png']])
    ).communities[0]?.icon,
    ''
  );
  // Nothing new: the same profile back, so nothing is saved.
  assert.equal(
    applyFreshPictures(
      card,
      oldSnoo,
      new Map([['c1', 'https://styles.redditmedia.com/t5_1/old.png']])
    ),
    card
  );
});

void test('an avatar with no picture shows the first character, capitalized', () => {
  assert.equal(initialOf('simran'), 'S');
  assert.equal(initialOf('  émile'), 'É');
  assert.equal(initialOf('🦊 fox'), '🦊');
  assert.equal(initialOf('[Display Name]'), 'D');
  assert.equal(initialOf('   '), '?');
});

void test('a part turned off is left off the card, placeholder and all', () => {
  const sample = sampleProfile('tester', '');
  const filled = {
    ...blank(),
    bio: 'Hi',
    gender: 'Woman',
    socials: [{ id: 's', kind: 'github' as const, handle: 'octo', url: '' }],
    communities: [{ id: 'c', name: 'devvit', desc: '', icon: null }],
    hidden: ['socials' as const, 'communities' as const],
  };
  const shown = shownProfile(filled);
  assert.deepEqual(
    [shown.bio, shown.gender, shown.socials, shown.communities],
    ['Hi', 'Woman', [], []]
  );
  // What's in a hidden part is kept, for turning it back on.
  assert.equal(
    parseProfile(JSON.parse(JSON.stringify(filled))).socials[0]?.handle,
    'octo'
  );
  // A new card's samples go too when their part is off.
  const quiet = shownProfile({ ...sample, hidden: ['socials'] });
  assert.equal(quiet.bio, '[About Text]');
  assert.ok(!showsPlaceholder(quiet, 'socials'));
  assert.ok(showsPlaceholder(quiet, 'communities'));
});

const link = { id: 's', kind: 'github' as const, handle: 'octo', url: '' };
const community = { id: 'c', name: 'devvit', desc: '', icon: null };
const app = {
  id: 'i',
  kind: 'app' as const,
  name: 'A',
  desc: '',
  tags: [],
  url: '',
  preview: '',
};
const song = sampleProfile('tester', '').song;

void test('the Redditor since panel takes the place of the communities', () => {
  assert.ok(showsRedditStats(blank()));
  // A new card has sample links and a sample community there.
  assert.ok(!showsRedditStats(sampleProfile('tester', '')));
  // Any community, or links under a song, leave it no room.
  assert.ok(!showsRedditStats({ ...blank(), communities: [community] }));
  const linksAndSong = { ...blank(), socials: [link], song };
  assert.ok(!showsRedditStats(linksAndSong));
  // With no song it goes under the links.
  assert.ok(showsRedditStats({ ...linksAndSong, song: null }));
  // Turning the links off frees the space again.
  assert.ok(showsRedditStats({ ...linksAndSong, hidden: ['socials'] }));
  // Apps, games and tools are on the back, so they don't matter.
  assert.ok(showsRedditStats({ ...blank(), song, items: [app] }));
});

void test('a card is only as tall as what is on it, unless it is full', () => {
  const full = (profile: Profile) =>
    !fitsContent(profile, showsRedditStats(profile));
  // A song, links and communities fill it; so does a new card's samples.
  assert.ok(
    full({ ...blank(), song, socials: [link], communities: [community] })
  );
  assert.ok(full(sampleProfile('tester', '')));
  // Apps, games or tools to flip to keep it full, whatever the front holds.
  assert.ok(full({ ...blank(), items: [app] }));
  // The panel under a song fills it.
  assert.ok(full({ ...blank(), song }));
  // Without Reddit's numbers there's no panel, so it shrinks.
  assert.ok(fitsContent({ ...blank(), song }, false));
  // The panel with no song, or only one or two of song, links and
  // communities, and it shrinks.
  assert.ok(!full(blank()));
  assert.ok(!full({ ...blank(), socials: [link] }));
  assert.ok(!full({ ...blank(), song, socials: [link] }));
  assert.ok(!full({ ...blank(), socials: [link], communities: [community] }));
  assert.ok(!full({ ...blank(), song, communities: [community] }));
  // A part that's turned off counts as missing.
  assert.ok(
    !full({
      ...blank(),
      song,
      socials: [link],
      communities: [community],
      hidden: ['communities'],
    })
  );
});

void test('Reddit stats are read safely and shown short', () => {
  const { stats } = parseProfileResponse({
    profile: {},
    stats: {
      joined: '2019-03-12T10:00:00.000Z',
      postKarma: 12_449,
      commentKarma: 980,
      trophies: [
        { name: 'Verified Email', icon: 'javascript:alert(1)' },
        { nope: 1 },
      ],
    },
  });
  assert.deepEqual(stats, {
    joined: '2019-03-12T10:00:00.000Z',
    postKarma: 12_449,
    commentKarma: 980,
    trophies: [{ name: 'Verified Email', icon: '' }],
  });
  assert.equal(
    parseProfileResponse({ profile: {}, stats: { joined: 'never' } }).stats,
    null
  );
  assert.equal(joinedLabel('2019-03-12T23:30:00.000Z'), 'Mar 12, 2019');
  assert.deepEqual(
    [compactNumber(980), compactNumber(12_449), compactNumber(1_250_000)],
    ['980', '12.4k', '1.3M']
  );
});

void test('the DM button starts open, and its popup says the right thing', () => {
  // Cards from before the DM button, and new ones, are open with no message.
  assert.deepEqual(parseProfile({ username: 'sam' }).dm, {
    mode: 'open',
    message: '',
  });
  assert.deepEqual(sampleProfile('sam', '').dm, { mode: 'open', message: '' });
  assert.equal(parseProfile({ dm: { mode: 'nope' } }).dm.mode, 'open');
  const card = (mode: DmMode, message: string) =>
    dmNote({ ...blank(), username: 'sam', dm: { mode, message } });
  assert.deepEqual(card('open', ''), {
    open: true,
    own: false,
    text: 'u/sam is open to DMs. Say hi!',
  });
  assert.deepEqual(card('open', 'Ask me about games'), {
    open: true,
    own: true,
    text: 'Ask me about games',
  });
  // Plain closed ignores a message kept from before.
  assert.deepEqual(card('closed', 'Old note'), {
    open: false,
    own: false,
    text: 'u/sam isn’t taking DMs right now.',
  });
  assert.deepEqual(card('closedNote', 'Back in June'), {
    open: false,
    own: true,
    text: 'Back in June',
  });
  assert.deepEqual(card('closedNote', ''), {
    open: false,
    own: false,
    text: 'u/sam isn’t taking DMs right now.',
  });
  assert.equal(
    dmLink('sam_1'),
    'https://www.reddit.com/message/compose/?to=sam_1'
  );
});
