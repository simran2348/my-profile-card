import { songByFile, themeSong } from './library.ts';

// The profile card's data model, shared by the server (which stores and edits
// it) and the client (which renders it). Everything that arrives as JSON goes
// through `parseProfile` / `parseDraft`, so neither side trusts raw input.

export const THEME_IDS = [
  'nitro',
  'arcade',
  'holo',
  'synthwave',
  'terminal',
  'scrapbook',
  'vinyl',
  'sakura',
  'deepsea',
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const THEME_LABELS: Record<ThemeId, string> = {
  nitro: 'Nitro (Discord style)',
  arcade: 'Arcade (pixel cartridges)',
  holo: 'Holo (trading card)',
  synthwave: 'Synthwave (neon sunset)',
  terminal: 'Terminal (hacker console)',
  scrapbook: 'Scrapbook (paper & stickers)',
  vinyl: 'Vinyl (record player)',
  sakura: 'Sakura (ink & petals)',
  deepsea: 'Deep Sea (porthole)',
};

export const NITRO_EFFECTS = ['starfall', 'hearts', 'snow'] as const;
export type NitroEffect = (typeof NITRO_EFFECTS)[number];

export const ITEM_KINDS = ['app', 'game', 'tool'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const SOCIAL_KINDS = [
  'github',
  'x',
  'youtube',
  'discord',
  'instagram',
  'twitch',
  'tiktok',
  'spotify',
  'linkedin',
  'website',
] as const;
export type SocialKind = (typeof SOCIAL_KINDS)[number];

export const SOCIAL_LABELS: Record<SocialKind, string> = {
  github: 'GitHub',
  x: 'X',
  youtube: 'YouTube',
  discord: 'Discord',
  instagram: 'Instagram',
  twitch: 'Twitch',
  tiktok: 'TikTok',
  spotify: 'Spotify',
  linkedin: 'LinkedIn',
  website: 'Website',
};

export type Item = {
  id: string;
  kind: ItemKind;
  name: string;
  /** A short summary: its first line shows in the list, all of it in the details. */
  desc: string;
  tags: string[];
  /** Where the Open / Play / Use button goes. Empty when there is no link. */
  url: string;
  /** Picture for the preview box. Empty: the item has no preview box. */
  preview: string;
};

export type Social = {
  id: string;
  kind: SocialKind;
  handle: string;
  /** Empty when the handle has no profile page (a Discord username). */
  url: string;
};

export type Community = {
  id: string;
  /** Subreddit name without the r/ prefix. */
  name: string;
  desc: string;
  /**
   * The subreddit's icon, looked up on Reddit when it's added. null: not
   * looked up yet; '': looked up, and it has none (or couldn't be found).
   */
  icon: string | null;
};

export type Song = {
  title: string;
  artist: string;
  /** Audio file: a URL or a file in public/audio. Empty means display only. */
  src: string;
};

/** The picture across the top of the card. */
export type Banner = {
  /** An uploaded PNG, JPG or animated GIF. */
  src: string;
};

export type Profile = {
  theme: ThemeId;
  effects: boolean;
  nitroEffect: NitroEffect;
  displayName: string;
  username: string;
  status: string;
  bio: string;
  /** Empty or null when the owner chose not to show it. */
  pronouns: string;
  age: number | null;
  gender: string;
  avatar: string;
  banner: Banner | null;
  song: Song | null;
  items: Item[];
  socials: Social[];
  communities: Community[];
};

export type ProfileResponse = {
  profile: Profile;
  isOwner: boolean;
};

export const LIMITS = {
  /** Reddit's longest post title. */
  postTitle: 300,
  name: 40,
  communityDesc: 40,
  desc: 220,
  tag: 18,
  tags: 4,
  bio: 120,
  status: 48,
  pronouns: 24,
  gender: 24,
  ageMin: 13,
  ageMax: 120,
  handle: 60,
  url: 500,
  items: 30,
  socials: 12,
  communities: 12,
} as const;

// ---------------------------------------------------------------- parsing

type JsonRecord = { [key: string]: unknown };

export const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isOneOf = <T extends string>(
  list: readonly T[],
  value: unknown
): value is T => list.some((entry) => entry === value);

/** Collapses runs of whitespace into one space and trims the ends. */
const squash = (value: string): string => value.replace(/\s+/g, ' ').trim();

/**
 * Trims, collapses whitespace and cuts a value down to `max` characters.
 * Characters are counted as people see them, so an emoji counts as one.
 */
export const cleanText = (value: unknown, max: number): string => {
  if (typeof value !== 'string') return '';
  const text = squash(value);
  return text.length <= max ? text : Array.from(text).slice(0, max).join('');
};

/** How many characters `value` has once saved, the way `cleanText` counts. */
export const textLength = (value: unknown): number =>
  typeof value === 'string' ? Array.from(squash(value)).length : 0;

/** Why `value` is too long to save, or null when it fits in `max`. */
const tooLong = (value: unknown, max: number): string | null => {
  const length = textLength(value);
  return length > max
    ? `It’s ${length} characters; the limit is ${max}.`
    : null;
};

/**
 * What's wrong with a form's answers, by field name: a sentence for each
 * field that can't be saved as typed. Empty when everything can.
 */
export type Problems<K extends string = string> = Partial<Record<K, string>>;

/** A problem with its field's label in front, for lists and errors. */
export const labelled = (label: string, problem: string): string =>
  `${label}: ${problem.charAt(0).toLowerCase()}${problem.slice(1)}`;

/** Keeps only http(s) URLs; anything else becomes an empty string. */
export const cleanUrl = (value: unknown): string => {
  const text = cleanText(value, LIMITS.url);
  if (!text) return '';
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text)
    ? text
    : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (!url.hostname.includes('.')) return '';
    return url.toString();
  } catch {
    return '';
  }
};

/** Audio sources may also be a bare file name from public/audio. */
export const cleanAudioSrc = (value: unknown): string => {
  const text = cleanText(value, LIMITS.url);
  if (!text) return '';
  if (/^[\w-][\w .-]*\.(mp3|ogg|m4a|wav|aac)$/i.test(text)) return text;
  // Anything else must be a full link, so a stray file name isn't read as a site.
  return /^https?:\/\//i.test(text) ? cleanUrl(text) : '';
};

/**
 * A Reddit avatar (snoovatar): a full-body figure on a see-through
 * background, so themes show it whole instead of cropping it into a frame.
 */
/** Hosts Reddit serves subreddit icons from. */
const ICON_HOSTS = /(^|\.)(redditmedia\.com|redd\.it|redditstatic\.com)$/;

/**
 * A subreddit icon's address, or '' for anything that isn't an https image
 * on one of Reddit's own hosts. Reddit sometimes sends the address with its
 * ampersands escaped as `&amp;`.
 */
export const cleanCommunityIcon = (value: unknown): string => {
  if (typeof value !== 'string') return '';
  const text = value.trim().replaceAll('&amp;', '&');
  if (!text || text.length > LIMITS.url) return '';
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || !ICON_HOSTS.test(url.hostname)) return '';
    return url.toString();
  } catch {
    return '';
  }
};

/** Communities whose icon hasn't been looked up yet. */
export const communitiesToLookUp = (profile: Profile): Community[] =>
  profile.communities.filter((community) => community.icon === null);

export type CommunityLookup = { name: string; icon: string };

/**
 * Puts looked-up icons (and Reddit's spelling of each name) on the
 * communities they belong to, by id. Communities that were removed in the
 * meantime are skipped, and ones already looked up are left alone.
 */
export const applyCommunityLookups = (
  profile: Profile,
  found: ReadonlyMap<string, CommunityLookup>
): Profile => ({
  ...profile,
  communities: profile.communities.map((community) => {
    const lookup = found.get(community.id);
    if (!lookup || community.icon !== null) return community;
    return {
      ...community,
      name: cleanSubreddit(lookup.name) || community.name,
      icon: cleanCommunityIcon(lookup.icon),
    };
  }),
});

/**
 * What an avatar shows with no picture: the display name's first character,
 * capitalized. An emoji counts as one character and isn't cut in half.
 */
export const initialOf = (name: string): string =>
  (Array.from(name.trim())[0] ?? '?').toUpperCase();

export const isRedditAvatar = (src: string): boolean =>
  /^https:\/\/(i|preview)\.redd\.it\/snoovatar\//.test(src);

/** A whole number from 13 to 120, or null. Accepts numbers and digit strings. */
export const cleanAge = (value: unknown): number | null => {
  const text = typeof value === 'number' ? String(value) : cleanText(value, 4);
  if (!/^\d{1,3}$/.test(text)) return null;
  const age = Number(text);
  return age >= LIMITS.ageMin && age <= LIMITS.ageMax ? age : null;
};

/** "r/foo", "/r/foo/", "reddit.com/r/foo" → "foo". Empty when invalid. */
export const cleanSubreddit = (value: unknown): string => {
  const text = cleanText(value, 80);
  const match =
    /^(?:https?:\/\/)?(?:[a-z]+\.)?(?:reddit\.com)?\/?(?:r\/)?([A-Za-z0-9_]{2,21})\/?$/i.exec(
      text
    );
  return match?.[1] ?? '';
};

/** The subreddit names typed in one box, separated by commas. */
export const splitCommunities = (value: unknown): string[] =>
  typeof value === 'string'
    ? value
        .split(',')
        .map((name) => cleanText(name, 80))
        .filter(Boolean)
    : [];

/**
 * Why a list of subreddits can't be saved, or null when it can: each must be
 * a subreddit name, on the list once, and there can be LIMITS.communities.
 */
export const communityListProblem = (
  names: readonly string[]
): string | null => {
  const seen = new Set<string>();
  for (const typed of names) {
    const name = cleanSubreddit(typed);
    if (!name) return `“${squash(typed)}” isn’t a subreddit name.`;
    if (seen.has(name.toLowerCase())) return `r/${name} is on the list twice.`;
    seen.add(name.toLowerCase());
  }
  return names.length > LIMITS.communities
    ? `That’s ${names.length} subreddits; the limit is ${LIMITS.communities}.`
    : null;
};

/** Why tags can't be saved, or null when they can: typed with commas, or a list. */
const tagsProblem = (value: string | readonly string[]): string | null => {
  const typed = typeof value === 'string' ? value.split(',') : value;
  const tags = [...new Set(typed.map(squash).filter(Boolean))];
  const long = tags.find((tag) => textLength(tag) > LIMITS.tag);
  if (long) {
    return `“${long}” is ${textLength(long)} characters; each tag can be up to ${LIMITS.tag}.`;
  }
  return tags.length > LIMITS.tags
    ? `That’s ${tags.length} tags; the limit is ${LIMITS.tags}.`
    : null;
};

export const cleanTags = (value: unknown): string[] => {
  const raw: unknown[] =
    typeof value === 'string'
      ? value.split(',')
      : Array.isArray(value)
        ? value
        : [];
  const tags: string[] = [];
  for (const entry of raw) {
    const tag = cleanText(entry, LIMITS.tag);
    if (tag && !tags.includes(tag)) tags.push(tag);
    if (tags.length >= LIMITS.tags) break;
  }
  return tags;
};

const cleanHandle = (value: unknown): string =>
  cleanText(value, LIMITS.handle).replace(/^@+/, '');

const HANDLE_URLS: Partial<Record<SocialKind, (handle: string) => string>> = {
  github: (h) => `https://github.com/${h}`,
  x: (h) => `https://x.com/${h}`,
  youtube: (h) => `https://www.youtube.com/@${h}`,
  instagram: (h) => `https://www.instagram.com/${h}`,
  twitch: (h) => `https://www.twitch.tv/${h}`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  spotify: (h) => `https://open.spotify.com/user/${h}`,
  linkedin: (h) => `https://www.linkedin.com/in/${h}`,
};

/** Spotify links end in a 22-character id, like /artist/4Z8W4fKeB5YxbusRsdQVPb. */
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;

/**
 * Works out the link for a social. A full URL wins; otherwise the handle is
 * turned into the site's profile URL. Discord usernames have no public page,
 * so they keep an empty URL and the card copies the name instead.
 */
/** A pasted link, as opposed to a username. */
const looksLikeUrl = (input: string): boolean =>
  /^https?:\/\//i.test(input) || /^[\w-]+(\.[\w-]+)+\//.test(input);

export const socialLink = (
  kind: SocialKind,
  handleOrUrl: string
): { handle: string; url: string } => {
  const input = cleanText(handleOrUrl, LIMITS.url);
  if (looksLikeUrl(input) || kind === 'website') {
    const url = cleanUrl(input);
    if (!url) return { handle: cleanHandle(input), url: '' };
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/').filter(Boolean);
    const path = parts.at(-1) ?? '';
    // A Spotify id means nothing to visitors, so name what it is instead.
    const spotifyType =
      kind === 'spotify' && SPOTIFY_ID.test(path) ? parts.at(-2) : undefined;
    const handle =
      kind === 'website' || !path
        ? parsed.hostname.replace(/^www\./, '')
        : (spotifyType ?? path.replace(/^@/, ''));
    return { handle: cleanHandle(handle), url };
  }
  const handle = cleanHandle(input).replace(/\s/g, '');
  const build = HANDLE_URLS[kind];
  return {
    handle,
    url: build && handle ? build(encodeURIComponent(handle)) : '',
  };
};

/** One box of the social links form: a site and what was typed for it. */
export type SocialInput = { kind: SocialKind; value: string };

/** Why a social link can't be used, or null when it can. Blank is fine. */
export const socialProblem = (
  kind: SocialKind,
  value: string
): string | null => {
  const input = squash(value);
  if (!input) return null;
  const long = tooLong(input, LIMITS.url);
  if (long) return long;
  if (kind !== 'website' && !looksLikeUrl(input)) {
    const typed = input.replace(/^@+/, '').replace(/\s/g, '');
    if (textLength(typed) > LIMITS.handle) {
      return `That username is ${textLength(typed)} characters; the limit is ${LIMITS.handle}.`;
    }
  }
  const { handle, url } = socialLink(kind, input);
  if (!handle) return 'Add a username or a link.';
  if (kind === 'website' && !url) return 'Use a web address, like mysite.com.';
  return null;
};

/** What's wrong with each box of the social links form. */
export const socialsProblems = (
  links: readonly SocialInput[]
): Problems<SocialKind> => {
  const problems: Problems<SocialKind> = {};
  for (const { kind, value } of links) {
    const problem = socialProblem(kind, value);
    if (problem) problems[kind] = problem;
  }
  return problems;
};

/**
 * What a social's box in the form shows: the username when the link was
 * built from it, otherwise the link that was pasted.
 */
export const socialInput = (social: Social): string =>
  social.url === '' || socialLink(social.kind, social.handle).url === social.url
    ? social.handle
    : social.url;

const parseItem = (value: unknown): Item | null => {
  if (!isRecord(value)) return null;
  const id = cleanText(value.id, 40);
  const name = cleanText(value.name, LIMITS.name);
  if (!id || !name || !isOneOf(ITEM_KINDS, value.kind)) return null;
  return {
    id,
    kind: value.kind,
    name,
    desc: cleanText(value.desc, LIMITS.desc),
    tags: cleanTags(value.tags),
    url: cleanUrl(value.url),
    preview: cleanUrl(value.preview),
  };
};

const parseSocial = (value: unknown): Social | null => {
  if (!isRecord(value)) return null;
  const id = cleanText(value.id, 40);
  const handle = cleanHandle(value.handle);
  // Bluesky is no longer offered; older cards keep the link as a website.
  const kind = value.kind === 'bluesky' ? 'website' : value.kind;
  if (!id || !handle || !isOneOf(SOCIAL_KINDS, kind)) return null;
  return { id, kind, handle, url: cleanUrl(value.url) };
};

const parseCommunity = (value: unknown): Community | null => {
  if (!isRecord(value)) return null;
  const id = cleanText(value.id, 40);
  const name = cleanSubreddit(value.name);
  if (!id || !name) return null;
  return {
    id,
    name,
    desc: cleanText(value.desc, LIMITS.communityDesc),
    icon:
      value.icon === null || value.icon === undefined
        ? null
        : cleanCommunityIcon(value.icon),
  };
};

const parseSong = (value: unknown): Song | null => {
  if (!isRecord(value)) return null;
  const title = cleanText(value.title, LIMITS.name);
  if (!title) return null;
  const src = cleanAudioSrc(value.src);
  // A bundled song always shows its library title and artist, so a fix to
  // the library reaches cards that picked the song earlier.
  const known = songByFile(src);
  if (known) return { title: known.title, artist: known.artist, src };
  return { title, artist: cleanText(value.artist, LIMITS.name), src };
};

const parseBanner = (value: unknown): Banner | null => {
  // Cards saved while video banners existed drop them.
  if (!isRecord(value) || value.kind === 'video') return null;
  const src = cleanUrl(value.src);
  return src ? { src } : null;
};

const parseList = <T>(
  value: unknown,
  parse: (entry: unknown) => T | null,
  max: number
) => {
  if (!Array.isArray(value)) return [];
  const list: T[] = [];
  for (const entry of value) {
    const parsed = parse(entry);
    if (parsed) list.push(parsed);
    if (list.length >= max) break;
  }
  return list;
};

/** Reads a stored or received profile. Missing or bad fields fall back. */
export const parseProfile = (value: unknown): Profile => {
  const source = isRecord(value) ? value : {};
  const username = cleanText(source.username, 40).replace(/^u\//, '');
  return {
    theme: isOneOf(THEME_IDS, source.theme) ? source.theme : 'nitro',
    effects: typeof source.effects === 'boolean' ? source.effects : true,
    nitroEffect: isOneOf(NITRO_EFFECTS, source.nitroEffect)
      ? source.nitroEffect
      : 'starfall',
    displayName:
      cleanText(source.displayName, LIMITS.name) || username || 'Redditor',
    username,
    status: cleanText(source.status, LIMITS.status),
    bio: cleanText(source.bio, LIMITS.bio),
    pronouns: cleanText(source.pronouns, LIMITS.pronouns),
    age: cleanAge(source.age),
    gender: cleanText(source.gender, LIMITS.gender),
    avatar: cleanUrl(source.avatar),
    banner: parseBanner(source.banner),
    song: parseSong(source.song),
    items: parseList(source.items, parseItem, LIMITS.items),
    socials: parseList(source.socials, parseSocial, LIMITS.socials),
    communities: parseList(
      source.communities,
      parseCommunity,
      LIMITS.communities
    ),
  };
};

// ---------------------------------------------------------------- checks

/** Thrown when a change can't be saved, with a message that is safe to show. */
export class EditError extends Error {}

/** Throws the first problem, with its field's label, as an `EditError`. */
export const refuse = (
  problems: Readonly<Record<string, string | undefined>>,
  labels: Readonly<Record<string, string>>
): void => {
  for (const [key, problem] of Object.entries(problems)) {
    if (problem) throw new EditError(labelled(labels[key] ?? key, problem));
  }
};

/** The user details fields, as the card owner sees them. */
export const DETAIL_LABELS = {
  displayName: 'Display name',
  status: 'Status',
  bio: 'About you',
  pronouns: 'Pronouns',
  age: 'Age',
  gender: 'Gender',
} as const;

/** User details as typed. Age is text until it's checked. */
export type DetailsInput = Record<keyof typeof DETAIL_LABELS, string>;

/**
 * What's wrong with typed user details. Text over its limit is refused
 * rather than cut short, so nothing is lost without the owner knowing.
 */
export const detailsProblems = (
  input: DetailsInput
): Problems<keyof DetailsInput> => {
  const problems: Problems<keyof DetailsInput> = {};
  const name = tooLong(input.displayName, LIMITS.name);
  if (!squash(input.displayName)) problems.displayName = 'Can’t be empty.';
  else if (name) problems.displayName = name;
  for (const key of ['status', 'bio', 'pronouns', 'gender'] as const) {
    const problem = tooLong(input[key], LIMITS[key]);
    if (problem) problems[key] = problem;
  }
  const age = squash(input.age);
  if (age && cleanAge(age) === null) {
    problems.age = `Use a whole number from ${LIMITS.ageMin} to ${LIMITS.ageMax}, or leave it empty.`;
  }
  return problems;
};

/** An app, game or tool's text fields, as the card owner sees them. */
export const ITEM_LABELS = {
  name: 'Name',
  url: 'Link',
  desc: 'Short summary',
  tags: 'Tags',
} as const;

/** An item's text as typed. Tags are typed with commas, or a list. */
export type ItemText = {
  name: string;
  url: string;
  desc: string;
  tags: string | readonly string[];
};

/** What's wrong with a typed app, game or tool. */
export const itemProblems = (
  input: ItemText
): Problems<keyof typeof ITEM_LABELS> => {
  const problems: Problems<keyof typeof ITEM_LABELS> = {};
  const name = tooLong(input.name, LIMITS.name);
  if (!squash(input.name)) problems.name = 'Can’t be empty.';
  else if (name) problems.name = name;
  const url = tooLong(input.url, LIMITS.url);
  if (url) problems.url = url;
  else if (squash(input.url) && !cleanUrl(input.url)) {
    problems.url = 'Use a web address, like https://…';
  }
  const desc = tooLong(input.desc, LIMITS.desc);
  if (desc) problems.desc = desc;
  const tags = tagsProblem(input.tags);
  if (tags) problems.tags = tags;
  return problems;
};

// ---------------------------------------------------------------- defaults

/** A theme's suggested song from the library, as the card stores it. */
export const songFor = (theme: ThemeId): Song | null => {
  const pick = themeSong(theme);
  return pick
    ? { title: pick.title, artist: pick.artist, src: pick.file }
    : null;
};

/** A new card's post title: one line, trimmed. Empty when nothing usable. */
export const cleanPostTitle = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

/** What a brand-new card shows, so every theme looks complete until edited. */
export const sampleProfile = (username: string, avatar: string): Profile =>
  parseProfile({
    theme: 'nitro',
    displayName: username || 'Redditor',
    username,
    avatar,
    status: 'Building my profile card',
    bio: 'I build apps and games on Reddit. Tap anything below to take a look.',
    song: songFor('nitro'),
    items: [
      {
        id: 's-app-1',
        kind: 'app',
        name: 'My Profile Card',
        desc: 'The card you’re looking at: an animated Reddit profile, built with Devvit.',
        tags: ['Devvit', 'React'],
        url: 'https://developers.reddit.com/',
      },
      {
        id: 's-app-2',
        kind: 'app',
        name: 'Sample app',
        desc: 'Describe what your app does in a sentence or two.',
        tags: ['Sample'],
      },
      {
        id: 's-app-3',
        kind: 'app',
        name: 'Another app',
        desc: 'Replace these samples from the Edit button.',
        tags: ['Sample'],
      },
      {
        id: 's-app-4',
        kind: 'app',
        name: 'One more app',
        desc: 'Lists page through three at a time.',
        tags: ['Sample'],
      },
      {
        id: 's-game-1',
        kind: 'game',
        name: 'Sample puzzle',
        desc: 'A short pitch for your game.',
        tags: ['Puzzle'],
      },
      {
        id: 's-game-2',
        kind: 'game',
        name: 'Sample racer',
        desc: 'Add a preview picture to show it here.',
        tags: ['Racing'],
      },
      {
        id: 's-game-3',
        kind: 'game',
        name: 'Sample quiz',
        desc: 'Play links can point to a Reddit post.',
        tags: ['Trivia'],
      },
      {
        id: 's-game-4',
        kind: 'game',
        name: 'Sample idle',
        desc: 'A short pitch for your game.',
        tags: ['Idle'],
      },
      {
        id: 's-game-5',
        kind: 'game',
        name: 'Sample arcade',
        desc: 'A short pitch for your game.',
        tags: ['Arcade'],
      },
      {
        id: 's-tool-1',
        kind: 'tool',
        name: 'Sample tool',
        desc: 'Something you made that helps people work.',
        tags: ['Sample'],
      },
      {
        id: 's-tool-2',
        kind: 'tool',
        name: 'Another tool',
        desc: 'Something you made that helps people work.',
        tags: ['Sample'],
      },
      {
        id: 's-tool-3',
        kind: 'tool',
        name: 'One more tool',
        desc: 'Something you made that helps people work.',
        tags: ['Sample'],
      },
    ],
    socials: [
      {
        id: 's-soc-1',
        kind: 'github',
        handle: 'github',
        url: 'https://github.com/',
      },
      { id: 's-soc-2', kind: 'x', handle: 'username', url: 'https://x.com/' },
      {
        id: 's-soc-3',
        kind: 'youtube',
        handle: 'channel',
        url: 'https://www.youtube.com/',
      },
      { id: 's-soc-4', kind: 'discord', handle: 'username', url: '' },
      {
        id: 's-soc-5',
        kind: 'instagram',
        handle: 'username',
        url: 'https://www.instagram.com/',
      },
      {
        id: 's-soc-6',
        kind: 'twitch',
        handle: 'username',
        url: 'https://www.twitch.tv/',
      },
      {
        id: 's-soc-7',
        kind: 'website',
        handle: 'reddit.com',
        url: 'https://www.reddit.com/',
      },
    ],
    communities: [
      { id: 's-sub-1', name: 'Devvit', desc: 'Building on Reddit' },
      { id: 's-sub-2', name: 'gamedev', desc: 'Game development' },
      { id: 's-sub-3', name: 'webdev', desc: 'Web development' },
      { id: 's-sub-4', name: 'reactjs', desc: 'React' },
    ],
  });

// ---------------------------------------------------------------- responses

export const parseProfileResponse = (value: unknown): ProfileResponse => {
  const source = isRecord(value) ? value : {};
  return {
    profile: parseProfile(source.profile),
    isOwner: source.isOwner === true,
  };
};

/** The `error` text of a failed API response, if it has one. */
export const readError = (value: unknown): string | null =>
  isRecord(value) && typeof value.error === 'string' ? value.error : null;
