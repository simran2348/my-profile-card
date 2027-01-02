/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  LIMITS,
  PLACEHOLDER_SLOTS,
  applyCommunityLookups,
  applyFreshPictures,
  accountAge,
  compactNumber,
  daysToCakeDay,
  joinedLabel,
  karmaClub,
  parseProfileResponse,
  cleanHobbies,
  hobbiesProblem,
  isCakeDay,
  dmLink,
  dmNote,
  initialOf,
  keptPlaceholders,
  showsGallery,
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
  isRating,
  playedProblems,
  ratingText,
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
    'hobbies',
    'socials',
    'communities',
  ]);
  assert.ok(
    !keptPlaceholders({ ...filled, hobbies: ['Chess'] }).includes('hobbies')
  );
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

void test('an older card shows the links it once hid, but not hidden communities', () => {
  const filled = {
    ...blank(),
    bio: 'Hi',
    socials: [{ id: 's', kind: 'github' as const, handle: 'octo', url: '' }],
    communities: [{ id: 'c', name: 'devvit', desc: '', icon: null }],
    hidden: ['socials', 'communities'],
  };
  // Stored before the switch existed: no showCommunities, only `hidden`.
  const stored: Record<string, unknown> = JSON.parse(JSON.stringify(filled));
  delete stored.showCommunities;
  const card = shownProfile(parseProfile(stored));
  assert.equal(card.socials[0]?.handle, 'octo');
  // The communities stay hidden, and are kept for turning them back on.
  assert.equal(card.showCommunities, false);
  assert.equal(card.communities[0]?.name, 'devvit');
  assert.ok(!('hidden' in card));
  assert.equal(parseProfile({ ...stored, hidden: [] }).showCommunities, true);
  assert.equal(
    parseProfile({ ...stored, showCommunities: true }).showCommunities,
    true
  );
});

void test('gallery photos are web links, each once, five at most', () => {
  const photo = (n: number) => `https://i.redd.it/photo-${n}.png`;
  const card = parseProfile({
    ...blank(),
    gallery: true,
    photos: [
      photo(1),
      'javascript:alert(1)',
      photo(1),
      7,
      ...[2, 3, 4, 5, 6].map(photo),
    ],
  });
  assert.deepEqual(card.photos, [1, 2, 3, 4, 5].map(photo));
  assert.equal(card.photos.length, LIMITS.photos);
  assert.equal(showsGallery(card), true);
  // Off, or on with nothing in it, the profile shows its usual parts.
  assert.equal(showsGallery({ ...card, gallery: false }), false);
  assert.equal(showsGallery({ ...card, photos: [] }), false);
  // Cards from before the gallery have it off and empty.
  const older = parseProfile(blank());
  assert.deepEqual([older.gallery, older.photos], [false, []]);
});

void test('hobbies are trimmed, kept once each, and cut to fit', () => {
  assert.deepEqual(cleanHobbies('  gaming , Hiking,gaming,, '), [
    'gaming',
    'Hiking',
  ]);
  assert.deepEqual(cleanHobbies(['  synth   wave ', 7, '']), ['synth wave']);
  assert.equal(cleanHobbies(['x'.repeat(30)])[0], 'x'.repeat(18));
  assert.equal(cleanHobbies('a,b,c,d,e,f,g,h').length, 6);
  assert.deepEqual(cleanHobbies(null), []);
  // Older cards have none.
  assert.deepEqual(parseProfile({}).hobbies, []);
  assert.deepEqual(parseProfile({ hobbies: ['Chess', 'chess'] }).hobbies, [
    'Chess',
    'chess',
  ]);
});

void test('hobbies that are too long or too many are explained', () => {
  assert.equal(hobbiesProblem(['Chess', 'Hiking']), null);
  assert.equal(hobbiesProblem([]), null);
  assert.match(hobbiesProblem(['x'.repeat(19)]) ?? '', /up to 18/);
  assert.match(
    hobbiesProblem(['a', 'b', 'c', 'd', 'e', 'f', 'g']) ?? '',
    /limit is 6/
  );
});

void test('a new card shows sample hobbies until some are added', () => {
  const sample = sampleProfile('tester', '');
  assert.ok(showsPlaceholder(sample, 'hobbies'));
  assert.ok(!showsPlaceholder({ ...sample, hobbies: ['Chess'] }, 'hobbies'));
  // Emptied once typed in, they're left off instead.
  assert.ok(!showsPlaceholder(blank(), 'hobbies'));
});

void test('cake day is the day and month someone joined, in a later year', () => {
  const joined = '2019-03-12T22:30:00.000Z';
  assert.ok(isCakeDay(joined, new Date('2026-03-12T00:00:00.000Z')));
  assert.ok(isCakeDay(joined, new Date('2026-03-12T23:59:59.000Z')));
  assert.ok(!isCakeDay(joined, new Date('2026-03-13T00:00:00.000Z')));
  assert.ok(!isCakeDay(joined, new Date('2026-04-12T12:00:00.000Z')));
  // The day they joined isn't a cake day yet.
  assert.ok(!isCakeDay(joined, new Date('2019-03-12T23:00:00.000Z')));
  assert.ok(!isCakeDay('not a date', new Date('2026-03-12T12:00:00.000Z')));
});

void test('someone who joined on 29 February celebrates on the 28th', () => {
  const leap = '2020-02-29T12:00:00.000Z';
  assert.ok(isCakeDay(leap, new Date('2023-02-28T12:00:00.000Z')));
  assert.ok(!isCakeDay(leap, new Date('2023-03-01T12:00:00.000Z')));
  assert.ok(isCakeDay(leap, new Date('2024-02-29T12:00:00.000Z')));
  assert.ok(!isCakeDay(leap, new Date('2024-02-28T12:00:00.000Z')));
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
  // Stats cached before badges and trophy details read without them.
  assert.deepEqual(stats, {
    joined: '2019-03-12T10:00:00.000Z',
    postKarma: 12_449,
    commentKarma: 980,
    badges: [],
    trophies: [
      { name: 'Verified Email', icon: '', description: '', granted: null },
    ],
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

void test('account badges and trophy details are read safely', () => {
  const { stats } = parseProfileResponse({
    profile: {},
    stats: {
      joined: '2019-03-12T10:00:00.000Z',
      postKarma: 10,
      commentKarma: 'lots',
      // Unknown ones are dropped and the rest put in the panel's order.
      badges: ['verified', 'superuser', 'moderator', 'verified', 7],
      trophies: [
        {
          name: 'Place',
          icon: 'https://www.redditstatic.com/awards2/place.png',
          description: '  2023  ',
          granted: '2023-07-25T10:00:00.000Z',
        },
        { name: 'Odd date', description: 42, granted: 'soon' },
      ],
    },
  });
  assert.deepEqual(stats?.badges, ['moderator', 'verified']);
  assert.equal(stats?.commentKarma, 0);
  assert.deepEqual(stats?.trophies, [
    {
      name: 'Place',
      icon: 'https://www.redditstatic.com/awards2/place.png',
      description: '2023',
      granted: '2023-07-25T10:00:00.000Z',
    },
    { name: 'Odd date', icon: '', description: '', granted: null },
  ]);
});

void test('the account age reads in years and months, in UTC', () => {
  const joined = '2019-03-12T10:00:00.000Z';
  const on = (iso: string) => accountAge(joined, new Date(iso));
  assert.equal(on('2027-01-02T12:00:00.000Z'), '7 yrs 9 mos');
  assert.equal(on('2027-03-12T00:00:00.000Z'), '8 yrs');
  assert.equal(on('2020-03-11T23:00:00.000Z'), '11 mos');
  assert.equal(on('2020-04-12T12:00:00.000Z'), '1 yr 1 mo');
  assert.equal(on('2019-04-01T12:00:00.000Z'), '20 days');
  assert.equal(on('2019-03-13T12:00:00.000Z'), '1 day');
  assert.equal(on('2019-03-12T22:00:00.000Z'), 'New');
  // A clock behind the join date, or a date that can't be read: nothing.
  assert.equal(on('2019-03-01T12:00:00.000Z'), '');
  assert.equal(accountAge('never', new Date()), '');
});

void test('the cake day countdown counts the same days as the cake day', () => {
  const joined = '2019-03-12T10:00:00.000Z';
  const days = (iso: string) => daysToCakeDay(joined, new Date(iso));
  assert.equal(days('2027-03-12T23:00:00.000Z'), 0);
  assert.equal(days('2027-03-11T01:00:00.000Z'), 1);
  assert.equal(days('2027-01-02T12:00:00.000Z'), 69);
  // Just after it, the next one is a year off.
  assert.equal(days('2027-03-13T00:00:00.000Z'), 365);
  // The first one is a year after joining, not the day itself.
  assert.equal(days('2019-03-12T12:00:00.000Z'), 366);
  // 29 February joiners: the 28th in other years, the 29th in leap years.
  const leap = '2020-02-29T12:00:00.000Z';
  assert.equal(daysToCakeDay(leap, new Date('2023-02-27T12:00:00.000Z')), 1);
  assert.equal(daysToCakeDay(leap, new Date('2024-02-28T12:00:00.000Z')), 1);
  assert.equal(daysToCakeDay('never', new Date()), null);
});

void test('karma clubs start at 1k', () => {
  assert.deepEqual(
    [999, 1_000, 16_429, 100_000, 2_400_000, -50].map(karmaClub),
    [null, '1k club', '10k club', '100k club', '1M club', null]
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

void test('played games keep half-star ratings from ½ to 5, and nothing else', () => {
  assert.deepEqual(
    [0.5, 1, 2.5, 5].map((rating) => isRating(rating)),
    [true, true, true, true]
  );
  assert.deepEqual(
    [0, 0.25, 5.5, -1, Number.NaN, '4'].map((rating) => isRating(rating)),
    [false, false, false, false, false, false]
  );
  assert.deepEqual([ratingText(4.5), ratingText(5)], ['4.5', '5']);
  const read = parseProfile({
    played: [
      {
        id: 'g1',
        name: '  GTA V ',
        cover: 'https://i.redd.it/c.png',
        rating: 4.5,
      },
      { id: 'g2', name: 'No cover', cover: 'javascript:alert(1)', rating: 3 },
      { id: 'g3', name: 'Unrated', cover: '', rating: 0 },
      { id: 'g4', name: '', cover: '', rating: 2 },
      { id: 'g5', name: 'Too good', cover: '', rating: 7 },
    ],
  });
  assert.deepEqual(read.played, [
    { id: 'g1', name: 'GTA V', cover: 'https://i.redd.it/c.png', rating: 4.5 },
    { id: 'g2', name: 'No cover', cover: '', rating: 3 },
  ]);
  // A card from before played games has none.
  assert.deepEqual(parseProfile({}).played, []);
  const many = Array.from({ length: LIMITS.played + 5 }, (_, n) => ({
    id: `g${n}`,
    name: `Game ${n}`,
    cover: '',
    rating: 1,
  }));
  assert.equal(parseProfile({ played: many }).played.length, LIMITS.played);
});

void test('a played game needs a name and a rating', () => {
  assert.deepEqual(playedProblems({ name: 'Celeste', rating: 5 }), {});
  assert.deepEqual(playedProblems({ name: ' ', rating: 0 }), {
    name: 'Can’t be empty.',
    rating: 'Tap the stars to rate it, from ½ to 5.',
  });
  assert.match(
    playedProblems({ name: 'x'.repeat(LIMITS.name + 1), rating: 2 }).name ?? '',
    /limit/
  );
});
