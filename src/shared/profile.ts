import { songByFile, songById } from './library.ts';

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

/** A game the owner plays, with their rating of it. */
export type PlayedGame = {
  id: string;
  name: string;
  /** Cover picture; empty shows a game icon instead. */
  cover: string;
  /** Out of 5, in half stars: 0.5, 1, 1.5 … 5. */
  rating: number;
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

/**
 * What the card's DM button says. Open shows the owner's message (or a
 * friendly default) and offers to send a DM; closed says they aren't taking
 * DMs; closed with a note shows their message instead of the default.
 */
export const DM_MODES = ['open', 'closed', 'closedNote'] as const;
export type DmMode = (typeof DM_MODES)[number];
export type Dm = {
  mode: DmMode;
  /** The owner's message. Kept while closed, for switching back. */
  message: string;
};

export type Profile = {
  theme: ThemeId;
  effects: boolean;
  nitroEffect: NitroEffect;
  displayName: string;
  username: string;
  status: string;
  bio: string;
  /** Short words for what the owner is into, shown as chips. */
  hobbies: string[];
  /** Empty or null when the owner chose not to show it. */
  age: number | null;
  gender: string;
  avatar: string;
  banner: Banner | null;
  song: Song | null;
  /**
   * Up to LIMITS.photos pictures or GIFs for the profile face's gallery.
   * Kept while the gallery is off, for turning it back on.
   */
  photos: string[];
  /**
   * The profile face shows the photos as a gallery in place of the hobbies,
   * socials and song, which are kept for when it's turned off again.
   */
  gallery: boolean;
  /** Apps, games and tools the owner made: the second face's Projects. */
  items: Item[];
  /** Games the owner plays, rated: the second face's Games played. */
  played: PlayedGame[];
  socials: Social[];
  communities: Community[];
  /** The Reddit face lists the communities; off keeps them for later. */
  showCommunities: boolean;
  dm: Dm;
  /** Parts still showing a sample because the owner hasn't filled them in. */
  placeholders: PlaceholderSlot[];
};

/**
 * The owner's Reddit account at a glance, for the "Redditor since" panel. It
 * comes from Reddit, not from the card, and isn't stored with it.
 */
export type RedditStats = {
  /** When the account was made, as an ISO date. */
  joined: string;
  postKarma: number;
  commentKarma: number;
  /**
   * What Reddit says about the account, in `REDDIT_BADGES` order. Empty when
   * Reddit leaves it out, as it might for some accounts.
   */
  badges: RedditBadge[];
  /** The trophies on their Reddit profile, newest first. */
  trophies: Trophy[];
};

/** The account badges the panel can show, most notable first. */
export const REDDIT_BADGES = [
  'admin',
  'moderator',
  'premium',
  'verified',
] as const;
export type RedditBadge = (typeof REDDIT_BADGES)[number];

export type Trophy = {
  name: string;
  icon: string;
  /** Reddit's line about it, often empty. */
  description: string;
  /** When Reddit gave it, as an ISO date, when it says. */
  granted: string | null;
};

/**
 * The parts of a card that show a sample until the owner fills them in: a
 * new card starts with all of them, and so does the editor's Reset.
 */
export const PLACEHOLDER_SLOTS = [
  'displayName',
  'status',
  'tags',
  'bio',
  'hobbies',
  'socials',
  'communities',
] as const;
export type PlaceholderSlot = (typeof PLACEHOLDER_SLOTS)[number];

/** What the card shows in a slot meanwhile. */
export const PLACEHOLDER_TEXT = {
  displayName: '[Display Name]',
  status: '[Status]',
  tags: '[User Tags]',
  bio: '[About Text]',
  hobbies: '[My Hobbies]',
  community: '[My Community]',
} as const;

/** The sample socials: dotted, and a tap does nothing. */
export const PLACEHOLDER_SOCIALS = ['discord', 'instagram', 'github'] as const;

/** The song a new card starts with. */
export const DEFAULT_SONG_ID = 'neo-synthwave';

export type ProfileResponse = {
  profile: Profile;
  isOwner: boolean;
  /** The owner's Reddit stats, for the card's Reddit side. */
  stats: RedditStats | null;
};

export const LIMITS = {
  /** Reddit's longest post title. */
  postTitle: 300,
  name: 40,
  communityDesc: 40,
  desc: 220,
  tag: 18,
  tags: 4,
  hobby: 18,
  hobbies: 6,
  /**
   * Room for a real About section, line breaks kept. The card shows three
   * lines of it and "Read more" opens the rest in a popup.
   */
  bio: 800,
  status: 48,
  /** Room for a short note about what DMs are welcome, line breaks kept. */
  dm: 800,
  gender: 24,
  ageMin: 13,
  ageMax: 120,
  handle: 60,
  url: 500,
  items: 30,
  /** Games on the Games played list. */
  played: 24,
  socials: 12,
  communities: 12,
  /** Pictures in the profile face's gallery. */
  photos: 5,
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
 * Like `squash`, but keeps line breaks, with no more than one empty line in
 * a row.
 */
const squashLines = (value: string): string =>
  value
    .split(/\r\n?|\n/)
    .map(squash)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/**
 * Trims, collapses whitespace and cuts a value down to `max` characters.
 * Characters are counted as people see them, so an emoji counts as one.
 */
export const cleanText = (value: unknown, max: number): string => {
  if (typeof value !== 'string') return '';
  const text = squash(value);
  return text.length <= max ? text : Array.from(text).slice(0, max).join('');
};

/** `cleanText` for text that keeps its line breaks, like a DM message. */
export const cleanLines = (value: unknown, max: number): string => {
  if (typeof value !== 'string') return '';
  const text = squashLines(value);
  return text.length <= max ? text : Array.from(text).slice(0, max).join('');
};

/** How many characters `value` has once saved, the way `cleanText` counts. */
export const textLength = (value: unknown): number =>
  typeof value === 'string' ? Array.from(squash(value)).length : 0;

/** Why `value` is too long to save, or null when it fits in `max`. */
const tooLong = (
  value: unknown,
  max: number,
  tidy: (text: string) => string = squash
): string | null => {
  const length = typeof value === 'string' ? Array.from(tidy(value)).length : 0;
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
 * capitalized. Spaces and punctuation are skipped, so "[Display Name]" gives
 * "D". An emoji counts as one character and isn't cut in half.
 */
export const initialOf = (name: string): string =>
  (
    Array.from(name).find((char) => !/[\s\p{P}]/u.test(char)) ?? '?'
  ).toUpperCase();

export const isRedditAvatar = (src: string): boolean =>
  /^https:\/\/(i|preview)\.redd\.it\/snoovatar\//.test(src);

/**
 * Whether the card's picture comes from Reddit: the owner's Snoo, or no
 * picture, which is what "use my Reddit avatar" saves when they have no Snoo.
 */
export const usesRedditAvatar = (avatar: string): boolean =>
  avatar === '' || isRedditAvatar(avatar);

/**
 * Puts the owner's current Reddit avatar and their communities' current
 * icons on a card. Null, or a community missing from `icons`, means Reddit
 * couldn't be asked, so what's saved stays. The avatar only replaces one from
 * Reddit, so a picture the owner chose in the meantime is kept. Gives back
 * the same profile when nothing changed.
 */
export const applyFreshPictures = (
  profile: Profile,
  avatar: string | null,
  icons: ReadonlyMap<string, string>
): Profile => {
  const nextAvatar =
    avatar !== null && usesRedditAvatar(profile.avatar)
      ? avatar
      : profile.avatar;
  let changed = nextAvatar !== profile.avatar;
  const communities = profile.communities.map((community) => {
    const found = icons.get(community.id);
    if (found === undefined) return community;
    const icon = cleanCommunityIcon(found);
    if (icon === community.icon) return community;
    changed = true;
    return { ...community, icon };
  });
  return changed ? { ...profile, avatar: nextAvatar, communities } : profile;
};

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
/** Why a list of short words (typed with commas, or a list) can't be saved. */
const wordsProblem = (
  value: string | readonly string[],
  each: number,
  most: number,
  noun: { one: string; many: string }
): string | null => {
  const typed = typeof value === 'string' ? value.split(',') : value;
  const words = [...new Set(typed.map(squash).filter(Boolean))];
  const long = words.find((word) => textLength(word) > each);
  if (long) {
    return `“${long}” is ${textLength(long)} characters; each ${noun.one} can be up to ${each}.`;
  }
  return words.length > most
    ? `That’s ${words.length} ${noun.many}; the limit is ${most}.`
    : null;
};

const tagsProblem = (value: string | readonly string[]): string | null =>
  wordsProblem(value, LIMITS.tag, LIMITS.tags, { one: 'tag', many: 'tags' });

/** Why the hobbies can't be saved, or null when they fit. */
export const hobbiesProblem = (
  value: string | readonly string[]
): string | null =>
  wordsProblem(value, LIMITS.hobby, LIMITS.hobbies, {
    one: 'hobby',
    many: 'hobbies',
  });

/**
 * A comma-separated string or a list, as unique short words: each cut to
 * `each` characters, at most `most` of them.
 */
const cleanWords = (value: unknown, each: number, most: number): string[] => {
  const raw: unknown[] =
    typeof value === 'string'
      ? value.split(',')
      : Array.isArray(value)
        ? value
        : [];
  const words: string[] = [];
  for (const entry of raw) {
    const word = cleanText(entry, each);
    if (word && !words.includes(word)) words.push(word);
    if (words.length >= most) break;
  }
  return words;
};

export const cleanTags = (value: unknown): string[] =>
  cleanWords(value, LIMITS.tag, LIMITS.tags);

export const cleanHobbies = (value: unknown): string[] =>
  cleanWords(value, LIMITS.hobby, LIMITS.hobbies);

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

/** A rating from half a star to five, in half stars. */
export const isRating = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value * 2) &&
  value >= 0.5 &&
  value <= 5;

/** "4.5", or "5" for a whole number of stars. */
export const ratingText = (rating: number): string =>
  Number.isInteger(rating) ? String(rating) : rating.toFixed(1);

const parsePlayed = (value: unknown): PlayedGame | null => {
  if (!isRecord(value) || !isRating(value.rating)) return null;
  const id = cleanText(value.id, 40);
  const name = cleanText(value.name, LIMITS.name);
  if (!id || !name) return null;
  return { id, name, cover: cleanUrl(value.cover), rating: value.rating };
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

/** Gallery photos: web addresses, each once, LIMITS.photos at most. */
const parsePhotos = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  const photos: string[] = [];
  for (const entry of value) {
    const src = cleanUrl(entry);
    if (src && !photos.includes(src)) photos.push(src);
    if (photos.length >= LIMITS.photos) break;
  }
  return photos;
};

/**
 * Whether the Reddit face lists the communities. Cards from when every part
 * could be hidden keep a hidden list of communities hidden.
 */
const parseShowCommunities = (source: JsonRecord): boolean => {
  if (typeof source.showCommunities === 'boolean') {
    return source.showCommunities;
  }
  return !(
    Array.isArray(source.hidden) && source.hidden.includes('communities')
  );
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

/** Each known entry once, in the usual order; anything else is dropped. */
const parseSet = <T extends string>(
  known: readonly T[],
  value: unknown
): T[] =>
  Array.isArray(value) ? known.filter((entry) => value.includes(entry)) : [];

/** Cards from before the DM button start open, with the default message. */
const parseDm = (value: unknown): Dm => {
  const source = isRecord(value) ? value : {};
  return {
    mode: isOneOf(DM_MODES, source.mode) ? source.mode : 'open',
    message: cleanLines(source.message, LIMITS.dm),
  };
};

/** Reads a stored or received profile. Missing or bad fields fall back. */
export const parseProfile = (value: unknown): Profile => {
  const source = isRecord(value) ? value : {};
  const username = cleanText(source.username, 40).replace(/^u\//, '');
  const placeholders = parseSet(PLACEHOLDER_SLOTS, source.placeholders);
  // A display name still waiting to be filled in stays empty.
  const nameFallback = placeholders.includes('displayName')
    ? ''
    : username || 'Redditor';
  return {
    theme: isOneOf(THEME_IDS, source.theme) ? source.theme : 'nitro',
    effects: typeof source.effects === 'boolean' ? source.effects : true,
    nitroEffect: isOneOf(NITRO_EFFECTS, source.nitroEffect)
      ? source.nitroEffect
      : 'starfall',
    displayName: cleanText(source.displayName, LIMITS.name) || nameFallback,
    username,
    status: cleanText(source.status, LIMITS.status),
    bio: cleanLines(source.bio, LIMITS.bio),
    hobbies: cleanHobbies(source.hobbies),
    age: cleanAge(source.age),
    gender: cleanText(source.gender, LIMITS.gender),
    avatar: cleanUrl(source.avatar),
    banner: parseBanner(source.banner),
    song: parseSong(source.song),
    photos: parsePhotos(source.photos),
    gallery: source.gallery === true,
    items: parseList(source.items, parseItem, LIMITS.items),
    played: parseList(source.played, parsePlayed, LIMITS.played),
    socials: parseList(source.socials, parseSocial, LIMITS.socials),
    communities: parseList(
      source.communities,
      parseCommunity,
      LIMITS.communities
    ),
    showCommunities: parseShowCommunities(source),
    dm: parseDm(source.dm),
    placeholders,
  };
};

/**
 * Whether the profile face shows the photo gallery, in place of the
 * hobbies, socials and song: it's turned on and has a photo.
 */
export const showsGallery = (profile: Profile): boolean =>
  profile.gallery && profile.photos.length > 0;

/** Whether a slot shows its sample: it's still marked, and still empty. */
export const showsPlaceholder = (
  profile: Profile,
  slot: PlaceholderSlot
): boolean => {
  if (!profile.placeholders.includes(slot)) return false;
  switch (slot) {
    case 'displayName':
      return !profile.displayName;
    case 'status':
      return !profile.status;
    case 'bio':
      return !profile.bio;
    case 'hobbies':
      return profile.hobbies.length === 0;
    case 'tags':
      return profile.age === null && !profile.gender;
    case 'socials':
      return profile.socials.length === 0;
    case 'communities':
      return profile.communities.length === 0;
  }
};

/** The marked slots that are still empty; one that's been filled in is dropped. */
export const keptPlaceholders = (profile: Profile): PlaceholderSlot[] =>
  PLACEHOLDER_SLOTS.filter((slot) => showsPlaceholder(profile, slot));

/** Sample text in a name, status or bio still waiting to be filled in. */
const withPlaceholderText = (profile: Profile): Profile => ({
  ...profile,
  displayName: showsPlaceholder(profile, 'displayName')
    ? PLACEHOLDER_TEXT.displayName
    : profile.displayName,
  status: showsPlaceholder(profile, 'status')
    ? PLACEHOLDER_TEXT.status
    : profile.status,
  bio: showsPlaceholder(profile, 'bio') ? PLACEHOLDER_TEXT.bio : profile.bio,
});

/**
 * The card as it's shown: a name, status or bio still waiting to be filled
 * in shows its sample text. The sample tags, hobbies, socials and community
 * are drawn by the card itself.
 */
export const shownProfile = (profile: Profile): Profile =>
  withPlaceholderText(profile);

/** What the DM popup says when the owner hasn't written a message. */
export const defaultDmText = (username: string, open: boolean): string => {
  const who = username ? `u/${username}` : 'This Redditor';
  return open
    ? `${who} is open to DMs. Say hi!`
    : `${who} isn’t taking DMs right now.`;
};

/** What the DM button's popup says, and whether it offers to send a DM. */
export const dmNote = (
  profile: Profile
): { open: boolean; text: string; own: boolean } => {
  const open = profile.dm.mode === 'open';
  const own = profile.dm.mode !== 'closed' && profile.dm.message !== '';
  return {
    open,
    own,
    text: own ? profile.dm.message : defaultDmText(profile.username, open),
  };
};

/** Reddit's page for writing to a user, which opens a chat with them. */
export const dmLink = (username: string): string =>
  `https://www.reddit.com/message/compose/?to=${encodeURIComponent(username)}`;

/** Why a DM message can't be saved, or null when it fits. */
export const dmProblem = (message: string): string | null =>
  tooLong(message, LIMITS.dm, squashLines);

/** "12.4k", "980", "1.2M": short enough for a badge. */
export const compactNumber = (value: number): string => {
  const abs = Math.abs(value);
  const round = (n: number) => String(Math.round(n * 10) / 10);
  if (abs >= 1e6) return `${round(value / 1e6)}M`;
  if (abs >= 1e3) return `${round(value / 1e3)}k`;
  return String(value);
};

/** "Mar 12, 2019", in UTC so it's the same day for every visitor. */
export const joinedLabel = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight UTC of the day `date` falls on, in ms. */
const utcDay = (date: Date): number =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

/** The owner's cake day in `year`: 28 February for a 29 February joiner. */
const cakeDayIn = (date: Date, year: number): number => {
  const month = date.getUTCMonth();
  let day = date.getUTCDate();
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  if (month === 1 && day === 29 && !leap) day = 28;
  return Date.UTC(year, month, day);
};

/**
 * Whether `now` is the owner's cake day: the day and month they joined
 * Reddit, in a later year, in UTC like the joined date. Someone who joined
 * on 29 February celebrates on the 28th in other years.
 */
export const isCakeDay = (joined: string, now: Date): boolean => {
  const date = new Date(joined);
  if (Number.isNaN(date.getTime())) return false;
  const year = now.getUTCFullYear();
  if (year <= date.getUTCFullYear()) return false;
  return cakeDayIn(date, year) === utcDay(now);
};

/** `count` and its noun, made plural past one: "1 yr", "6 yrs". */
const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

/**
 * How old the account is on `now`: "6 yrs 9 mos", "9 mos", "12 days", or
 * "New" on the day it was made. In UTC, like the joined date.
 */
export const accountAge = (joined: string, now: Date): string => {
  const date = new Date(joined);
  if (Number.isNaN(date.getTime()) || now.getTime() < date.getTime()) {
    return '';
  }
  let months =
    (now.getUTCFullYear() - date.getUTCFullYear()) * 12 +
    now.getUTCMonth() -
    date.getUTCMonth();
  if (now.getUTCDate() < date.getUTCDate()) months -= 1;
  if (months <= 0) {
    const days = Math.round((utcDay(now) - utcDay(date)) / DAY_MS);
    return days <= 0 ? 'New' : plural(days, 'day', 'days');
  }
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return plural(rest, 'mo', 'mos');
  return rest === 0
    ? plural(years, 'yr', 'yrs')
    : `${plural(years, 'yr', 'yrs')} ${plural(rest, 'mo', 'mos')}`;
};

/**
 * Days from `now` until the owner's next cake day: 0 on the day itself, 1
 * the day before. Counts the same days as `isCakeDay`, so the first one is
 * a year after joining. Null when the joined date can't be read.
 */
export const daysToCakeDay = (joined: string, now: Date): number | null => {
  const date = new Date(joined);
  if (Number.isNaN(date.getTime())) return null;
  const today = utcDay(now);
  let year = Math.max(now.getUTCFullYear(), date.getUTCFullYear() + 1);
  if (cakeDayIn(date, year) < today) year += 1;
  return Math.round((cakeDayIn(date, year) - today) / DAY_MS);
};

/** Total karma the clubs count from: 1k, 10k, 100k, 1M. */
const KARMA_CLUBS = [1e6, 1e5, 1e4, 1e3];

/** "10k club" for 10,000 to 99,999 karma, and so on; null below 1,000. */
export const karmaClub = (total: number): string | null => {
  const club = KARMA_CLUBS.find((size) => total >= size);
  return club ? `${compactNumber(club)} club` : null;
};

/** Reads Reddit stats sent by the server or kept in its cache. */
export const parseStats = (value: unknown): RedditStats | null => {
  if (!isRecord(value)) return null;
  const { joined, postKarma, commentKarma, badges, trophies } = value;
  if (typeof joined !== 'string' || !joinedLabel(joined)) return null;
  const karma = (n: unknown) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0;
  // Stats cached before badges, dates and descriptions came in still read,
  // without them.
  const given = Array.isArray(badges) ? badges : [];
  return {
    joined,
    postKarma: karma(postKarma),
    commentKarma: karma(commentKarma),
    badges: REDDIT_BADGES.filter((badge) => given.includes(badge)),
    trophies: Array.isArray(trophies)
      ? trophies.flatMap((entry): Trophy[] => {
          if (!isRecord(entry)) return [];
          const name = cleanText(entry.name, 60);
          if (!name) return [];
          const granted =
            typeof entry.granted === 'string' && joinedLabel(entry.granted)
              ? entry.granted
              : null;
          return [
            {
              name,
              icon: cleanUrl(entry.icon),
              description: cleanText(entry.description, 140),
              granted,
            },
          ];
        })
      : [],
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
  input: DetailsInput,
  /** The name may be left empty: the card shows its placeholder. */
  nameOptional = false
): Problems<keyof DetailsInput> => {
  const problems: Problems<keyof DetailsInput> = {};
  const name = tooLong(input.displayName, LIMITS.name);
  if (!squash(input.displayName)) {
    if (!nameOptional) problems.displayName = 'Can’t be empty.';
  } else if (name) problems.displayName = name;
  for (const key of ['status', 'gender'] as const) {
    const problem = tooLong(input[key], LIMITS[key]);
    if (problem) problems[key] = problem;
  }
  // The About text keeps its line breaks, so they count like the DM message's.
  const bio = tooLong(input.bio, LIMITS.bio, squashLines);
  if (bio) problems.bio = bio;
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

/** A played game's fields, as the card owner sees them. */
export const PLAYED_LABELS = {
  name: 'Name',
  rating: 'Rating',
} as const;

/** A played game as typed: its rating is 0 until a star is tapped. */
export type PlayedText = { name: string; rating: number };

/** What's wrong with a typed played game. */
export const playedProblems = (
  input: PlayedText
): Problems<keyof typeof PLAYED_LABELS> => {
  const problems: Problems<keyof typeof PLAYED_LABELS> = {};
  const name = tooLong(input.name, LIMITS.name);
  if (!squash(input.name)) problems.name = 'Can’t be empty.';
  else if (name) problems.name = name;
  if (!isRating(input.rating)) {
    problems.rating = 'Tap the stars to rate it, from ½ to 5.';
  }
  return problems;
};

// ---------------------------------------------------------------- defaults

/** A new card's post title: one line, trimmed. Empty when nothing usable. */
export const cleanPostTitle = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

/** The default song, as the card stores it. */
export const defaultSong = (): Song | null => {
  const pick = songById(DEFAULT_SONG_ID);
  return pick
    ? { title: pick.title, artist: pick.artist, src: pick.file }
    : null;
};

/**
 * What a brand-new card shows: the owner's Reddit avatar, the default song,
 * and a placeholder in every other part until it's filled in. There are no
 * projects or played games, so it has no second face yet.
 */
export const sampleProfile = (username: string, avatar: string): Profile =>
  parseProfile({
    theme: 'nitro',
    displayName: '',
    username,
    avatar,
    song: defaultSong(),
    placeholders: [...PLACEHOLDER_SLOTS],
  });

// ---------------------------------------------------------------- responses

export const parseProfileResponse = (value: unknown): ProfileResponse => {
  const source = isRecord(value) ? value : {};
  return {
    profile: parseProfile(source.profile),
    isOwner: source.isOwner === true,
    stats: parseStats(source.stats),
  };
};

/** The `error` text of a failed API response, if it has one. */
export const readError = (value: unknown): string | null =>
  isRecord(value) && typeof value.error === 'string' ? value.error : null;
