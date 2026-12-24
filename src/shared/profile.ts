import { songByFile, songById, themeSong } from './library.ts';

// The profile card's data model, shared by the server (which stores and edits
// it) and the client (which renders it). Everything that arrives as JSON goes
// through `parseProfile` / `parseEdit`, so neither side trusts raw input.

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
  /** Short line under the name, e.g. "Puzzle · 1 player". */
  sub: string;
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
  sub: 40,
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

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isOneOf = <T extends string>(
  list: readonly T[],
  value: unknown
): value is T => list.some((entry) => entry === value);

/** Trims, collapses whitespace and cuts a value down to `max` characters. */
export const cleanText = (value: unknown, max: number): string => {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, max);
};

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
 * The subreddits from `names` that aren't on the card yet, cleaned, in the
 * order typed, each once.
 */
export const newCommunities = (
  profile: Profile,
  names: readonly string[]
): string[] => {
  const seen = new Set(
    profile.communities.map((community) => community.name.toLowerCase())
  );
  const fresh: string[] = [];
  for (const typed of names) {
    const name = cleanSubreddit(typed);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    fresh.push(name);
  }
  return fresh;
};

/** Why these subreddits can't be added, or null when they can. */
export const communitiesProblem = (
  profile: Profile,
  names: readonly string[]
): string | null => {
  if (names.length === 0) return 'Add a subreddit name, like r/devvit.';
  const bad = names.filter((name) => !cleanSubreddit(name));
  if (bad.length > 0) {
    const list = bad.map((name) => `“${name}”`).join(', ');
    return `${list} ${bad.length === 1 ? 'isn’t a subreddit name' : 'aren’t subreddit names'}. Use names like r/devvit, separated by commas.`;
  }
  const fresh = newCommunities(profile, names);
  if (fresh.length === 0) {
    return names.length === 1
      ? `r/${cleanSubreddit(names[0])} is already on your card.`
      : 'Those are all on your card already.';
  }
  const room = LIMITS.communities - profile.communities.length;
  if (fresh.length > room) {
    return room <= 0
      ? `You can link up to ${LIMITS.communities} subreddits. Remove one to add another.`
      : `You can link up to ${LIMITS.communities} subreddits, so there’s room for ${room} more.`;
  }
  return null;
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
export const socialLink = (
  kind: SocialKind,
  handleOrUrl: string
): { handle: string; url: string } => {
  const input = cleanText(handleOrUrl, LIMITS.url);
  const looksLikeUrl =
    /^https?:\/\//i.test(input) || /^[\w-]+(\.[\w-]+)+\//.test(input);
  if (looksLikeUrl || kind === 'website') {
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
  if (!cleanText(value, LIMITS.url)) return null;
  const { handle, url } = socialLink(kind, value);
  if (!handle) return `${SOCIAL_LABELS[kind]}: add a username or a link.`;
  if (kind === 'website' && !url) {
    return 'Website: that needs a web address, like mysite.com.';
  }
  return null;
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
    sub: cleanText(value.sub, LIMITS.sub),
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
    desc: cleanText(value.desc, LIMITS.sub),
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

// ---------------------------------------------------------------- edits

export type ItemInput = {
  kind: ItemKind;
  name: string;
  sub: string;
  desc: string;
  tags: string;
  url: string;
  preview: string;
};

export type ProfileEdit =
  | {
      op: 'details';
      displayName: string;
      status: string;
      bio: string;
      pronouns: string;
      /** As typed; checked by `applyEdit`. Empty hides it. */
      age: string;
      gender: string;
    }
  | { op: 'avatar'; avatar: string }
  | { op: 'banner'; banner: string | null }
  | { op: 'look'; theme: ThemeId; effects: boolean; nitroEffect: NitroEffect }
  /** A song from the app's library (`SONGS`), or null to hide the song bar. */
  | { op: 'song'; songId: string | null }
  | { op: 'addItem'; item: ItemInput }
  | { op: 'updateItem'; id: string; item: ItemInput }
  | { op: 'removeItem'; id: string }
  | { op: 'moveItem'; id: string; to: 'up' | 'down' | 'top' }
  | { op: 'socials'; links: SocialInput[] }
  | { op: 'addCommunities'; names: string[] }
  | { op: 'removeCommunity'; id: string }
  | { op: 'clearAll' };

/** Thrown by `applyEdit` with a message that is safe to show the user. */
export class EditError extends Error {}

/**
 * Why a status can't be used, or null when it can. Longer than
 * LIMITS.status is refused rather than cut short, so nothing is lost
 * without the owner knowing. Empty is fine: it hides the status.
 */
export const statusProblem = (value: unknown): string | null =>
  cleanText(value, LIMITS.status + 1).length > LIMITS.status
    ? `Your status can be up to ${LIMITS.status} characters. Shorten it, or leave it empty to hide it.`
    : null;

const parseItemInput = (value: unknown): ItemInput | null => {
  if (!isRecord(value) || !isOneOf(ITEM_KINDS, value.kind)) return null;
  return {
    kind: value.kind,
    name: typeof value.name === 'string' ? value.name : '',
    sub: typeof value.sub === 'string' ? value.sub : '',
    desc: typeof value.desc === 'string' ? value.desc : '',
    tags: typeof value.tags === 'string' ? value.tags : '',
    url: typeof value.url === 'string' ? value.url : '',
    preview: typeof value.preview === 'string' ? value.preview : '',
  };
};

const str = (value: unknown): string =>
  typeof value === 'string' ? value : '';

/** Reads an edit request. Returns null when it is not a known edit. */
export const parseEdit = (value: unknown): ProfileEdit | null => {
  if (!isRecord(value)) return null;
  const id = cleanText(value.id, 40);
  switch (value.op) {
    case 'details':
      return {
        op: 'details',
        displayName: str(value.displayName),
        status: str(value.status),
        bio: str(value.bio),
        pronouns: str(value.pronouns),
        age: typeof value.age === 'number' ? String(value.age) : str(value.age),
        gender: str(value.gender),
      };
    case 'avatar':
      return { op: 'avatar', avatar: str(value.avatar) };
    case 'banner':
      if (value.banner === null) return { op: 'banner', banner: null };
      return typeof value.banner === 'string'
        ? { op: 'banner', banner: value.banner }
        : null;
    case 'look':
      if (!isOneOf(THEME_IDS, value.theme)) return null;
      return {
        op: 'look',
        theme: value.theme,
        effects: value.effects !== false,
        nitroEffect: isOneOf(NITRO_EFFECTS, value.nitroEffect)
          ? value.nitroEffect
          : 'starfall',
      };
    case 'song':
      if (value.songId === null) return { op: 'song', songId: null };
      return typeof value.songId === 'string'
        ? { op: 'song', songId: value.songId }
        : null;
    case 'addItem': {
      const item = parseItemInput(value.item);
      return item ? { op: 'addItem', item } : null;
    }
    case 'updateItem': {
      const item = parseItemInput(value.item);
      return item && id ? { op: 'updateItem', id, item } : null;
    }
    case 'removeItem':
      return id ? { op: 'removeItem', id } : null;
    case 'moveItem':
      if (
        !id ||
        (value.to !== 'up' && value.to !== 'down' && value.to !== 'top')
      )
        return null;
      return { op: 'moveItem', id, to: value.to };
    case 'socials': {
      if (!Array.isArray(value.links)) return null;
      const links: SocialInput[] = [];
      for (const entry of value.links) {
        if (!isRecord(entry)) return null;
        const kind = entry.kind;
        if (!isOneOf(SOCIAL_KINDS, kind)) return null;
        if (links.some((link) => link.kind === kind)) return null;
        links.push({ kind, value: str(entry.value) });
      }
      return { op: 'socials', links };
    }
    case 'addCommunities':
      if (!Array.isArray(value.names)) return null;
      return { op: 'addCommunities', names: value.names.map(str) };
    case 'removeCommunity':
      return id ? { op: 'removeCommunity', id } : null;
    case 'clearAll':
      return { op: 'clearAll' };
    default:
      return null;
  }
};

const buildItem = (id: string, input: ItemInput): Item => {
  const name = cleanText(input.name, LIMITS.name);
  if (!name) throw new EditError('Give it a name.');
  const url = cleanUrl(input.url);
  if (cleanText(input.url, LIMITS.url) && !url) {
    throw new EditError('The link must be a web address, like https://…');
  }
  return {
    id,
    kind: input.kind,
    name,
    sub: cleanText(input.sub, LIMITS.sub),
    desc: cleanText(input.desc, LIMITS.desc),
    tags: cleanTags(input.tags),
    url,
    preview: cleanUrl(input.preview),
  };
};

const requireIndex = <T extends { id: string }>(
  list: readonly T[],
  id: string
): number => {
  const index = list.findIndex((entry) => entry.id === id);
  if (index < 0)
    throw new EditError('That entry no longer exists. Reload the card.');
  return index;
};

/**
 * Returns a new profile with the edit applied. `newId` makes ids for new
 * entries. Throws `EditError` when the edit can't be made.
 */
export const applyEdit = (
  profile: Profile,
  edit: ProfileEdit,
  newId: () => string
): Profile => {
  switch (edit.op) {
    case 'details': {
      const displayName = cleanText(edit.displayName, LIMITS.name);
      if (!displayName)
        throw new EditError('Your display name can’t be empty.');
      const ageText = cleanText(edit.age, 8);
      const age = cleanAge(ageText);
      if (ageText && age === null) {
        throw new EditError(
          `Age must be a whole number from ${LIMITS.ageMin} to ${LIMITS.ageMax}. Leave it empty to hide it.`
        );
      }
      const problem = statusProblem(edit.status);
      if (problem) throw new EditError(problem);
      return {
        ...profile,
        displayName,
        status: cleanText(edit.status, LIMITS.status),
        bio: cleanText(edit.bio, LIMITS.bio),
        pronouns: cleanText(edit.pronouns, LIMITS.pronouns),
        age,
        gender: cleanText(edit.gender, LIMITS.gender),
      };
    }
    case 'avatar':
      return { ...profile, avatar: cleanUrl(edit.avatar) };
    case 'banner': {
      if (edit.banner === null) return { ...profile, banner: null };
      const src = cleanUrl(edit.banner);
      if (!src) throw new EditError('Upload an image or GIF for the banner.');
      return { ...profile, banner: { src } };
    }
    case 'look':
      return {
        ...profile,
        theme: edit.theme,
        effects: edit.effects,
        nitroEffect: edit.nitroEffect,
      };
    case 'song': {
      if (edit.songId === null) return { ...profile, song: null };
      const pick = songById(edit.songId);
      if (!pick) throw new EditError('Pick a song from the list.');
      return {
        ...profile,
        song: { title: pick.title, artist: pick.artist, src: pick.file },
      };
    }
    case 'addItem': {
      if (profile.items.length >= LIMITS.items) {
        throw new EditError(
          `You can show up to ${LIMITS.items} apps, games and tools.`
        );
      }
      return {
        ...profile,
        items: [...profile.items, buildItem(newId(), edit.item)],
      };
    }
    case 'updateItem': {
      const index = requireIndex(profile.items, edit.id);
      const items = [...profile.items];
      items[index] = buildItem(edit.id, edit.item);
      return { ...profile, items };
    }
    case 'removeItem':
      requireIndex(profile.items, edit.id);
      return {
        ...profile,
        items: profile.items.filter((item) => item.id !== edit.id),
      };
    case 'moveItem': {
      const index = requireIndex(profile.items, edit.id);
      const item = profile.items[index];
      if (!item) return profile;
      const rest = profile.items.filter((entry) => entry.id !== edit.id);
      // Move among items of the same kind, since each kind is its own list.
      const sameKind = rest
        .map((entry, at) => ({ entry, at }))
        .filter(({ entry }) => entry.kind === item.kind);
      const position = profile.items
        .slice(0, index)
        .filter((entry) => entry.kind === item.kind).length;
      const target =
        edit.to === 'top'
          ? 0
          : edit.to === 'up'
            ? Math.max(0, position - 1)
            : position + 1;
      const anchor = sameKind[target];
      const last = sameKind[sameKind.length - 1];
      const insertAt = anchor ? anchor.at : last ? last.at + 1 : rest.length;
      rest.splice(insertAt, 0, item);
      return { ...profile, items: rest };
    }
    case 'socials': {
      // Every social at once, in the form's order. A blank box leaves that
      // site off the card; one that's filled in keeps the id it had.
      const socials: Social[] = [];
      for (const { kind, value } of edit.links) {
        const problem = socialProblem(kind, value);
        if (problem) throw new EditError(problem);
        if (!cleanText(value, LIMITS.url)) continue;
        const { handle, url } = socialLink(kind, value);
        const id =
          profile.socials.find((social) => social.kind === kind)?.id ?? newId();
        socials.push({ id, kind, handle, url });
      }
      return { ...profile, socials };
    }
    case 'addCommunities': {
      const problem = communitiesProblem(profile, edit.names);
      if (problem) throw new EditError(problem);
      return {
        ...profile,
        communities: [
          ...profile.communities,
          ...newCommunities(profile, edit.names).map((name) => ({
            id: newId(),
            name,
            desc: '',
            icon: null,
          })),
        ],
      };
    }
    case 'removeCommunity':
      requireIndex(profile.communities, edit.id);
      return {
        ...profile,
        communities: profile.communities.filter(
          (entry) => entry.id !== edit.id
        ),
      };
    case 'clearAll':
      return {
        ...profile,
        items: [],
        socials: [],
        communities: [],
        song: null,
      };
  }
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
        sub: 'Devvit app',
        desc: 'The card you are looking at: an animated Reddit profile, built with Devvit.',
        tags: ['Devvit', 'React'],
        url: 'https://developers.reddit.com/',
      },
      {
        id: 's-app-2',
        kind: 'app',
        name: 'Sample app',
        sub: 'Web app',
        desc: 'Describe what your app does in a sentence or two.',
        tags: ['Sample'],
      },
      {
        id: 's-app-3',
        kind: 'app',
        name: 'Another app',
        sub: 'Mobile app',
        desc: 'Replace these samples from the Edit button.',
        tags: ['Sample'],
      },
      {
        id: 's-app-4',
        kind: 'app',
        name: 'One more app',
        sub: 'Browser extension',
        desc: 'Lists page through three at a time.',
        tags: ['Sample'],
      },
      {
        id: 's-game-1',
        kind: 'game',
        name: 'Sample puzzle',
        sub: 'Puzzle · 1 player',
        desc: 'A short pitch for your game.',
        tags: ['Puzzle'],
      },
      {
        id: 's-game-2',
        kind: 'game',
        name: 'Sample racer',
        sub: 'Racing · 2 players',
        desc: 'Add a preview picture to show it here.',
        tags: ['Racing'],
      },
      {
        id: 's-game-3',
        kind: 'game',
        name: 'Sample quiz',
        sub: 'Trivia · multiplayer',
        desc: 'Play links can point to a Reddit post.',
        tags: ['Trivia'],
      },
      {
        id: 's-game-4',
        kind: 'game',
        name: 'Sample idle',
        sub: 'Idle · 1 player',
        desc: 'A short pitch for your game.',
        tags: ['Idle'],
      },
      {
        id: 's-game-5',
        kind: 'game',
        name: 'Sample arcade',
        sub: 'Arcade · 1 player',
        desc: 'A short pitch for your game.',
        tags: ['Arcade'],
      },
      {
        id: 's-tool-1',
        kind: 'tool',
        name: 'Sample tool',
        sub: 'CLI',
        desc: 'Something you made that helps people work.',
        tags: ['Sample'],
      },
      {
        id: 's-tool-2',
        kind: 'tool',
        name: 'Another tool',
        sub: 'Mod tool',
        desc: 'Something you made that helps people work.',
        tags: ['Sample'],
      },
      {
        id: 's-tool-3',
        kind: 'tool',
        name: 'One more tool',
        sub: 'Library',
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
