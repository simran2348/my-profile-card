import { songByFile, songById } from './library.ts';
import {
  DEFAULT_SONG_ID,
  DETAIL_LABELS,
  DM_MODES,
  EditError,
  ITEM_KINDS,
  ITEM_LABELS,
  LIMITS,
  NITRO_EFFECTS,
  PLACEHOLDER_SLOTS,
  PLAYED_LABELS,
  SOCIAL_KINDS,
  SOCIAL_LABELS,
  THEME_IDS,
  cleanAge,
  cleanHobbies,
  cleanSubreddit,
  cleanTags,
  cleanLines,
  cleanText,
  cleanUrl,
  communityListProblem,
  detailsProblems,
  dmProblem,
  hobbiesProblem,
  isOneOf,
  isRecord,
  isRating,
  isRedditAvatar,
  itemProblems,
  keptPlaceholders,
  labelled,
  playedProblems,
  socialInput,
  socialLink,
  socialProblem,
  type Community,
  type DetailsInput,
  type Dm,
  type Item,
  type ItemKind,
  type NitroEffect,
  type PlaceholderSlot,
  type PlayedGame,
  type Profile,
  type Social,
  type SocialInput,
  type Song,
  type ThemeId,
} from './profile.ts';

// The editor's working copy of a card. The editor changes it freely as the
// owner types, shows it live in the preview, and sends all of it on Save.
// The server checks every part again with the same rules before storing it.

/** An app, game or tool as it's being edited. */
export type DraftItem = {
  /** Its id on the card, or a temporary one for an item added in the editor. */
  id: string;
  kind: ItemKind;
  name: string;
  url: string;
  desc: string;
  tags: string[];
  /** Its preview picture's address; empty for none. */
  preview: string;
};

/** A played game as it's being edited. */
export type DraftPlayed = {
  /** Its id on the card, or a temporary one for a game added in the editor. */
  id: string;
  name: string;
  /** Its cover picture's address; empty for none. */
  cover: string;
  /** Half stars, 0.5 to 5; 0 until one is tapped. */
  rating: number;
};

/** The `song` of a draft that keeps a song not from the library as it is. */
export const CURRENT_SONG = '.current';

export type ProfileDraft = {
  theme: ThemeId;
  effects: boolean;
  nitroEffect: NitroEffect;
  details: DetailsInput;
  /** Hobbies as typed, one per entry. */
  hobbies: string[];
  /** A picture's address; empty means the owner's Reddit avatar. */
  avatar: string;
  /** A picture's address; empty means no banner. */
  banner: string;
  /** A library song's id, CURRENT_SONG, or null for no song. */
  song: string | null;
  /** The gallery's pictures' addresses, in the order they show. */
  photos: string[];
  /** The profile face shows the gallery instead of hobbies, socials and song. */
  gallery: boolean;
  items: DraftItem[];
  played: DraftPlayed[];
  /** One entry per site, in the form's order; an empty value leaves it off. */
  socials: SocialInput[];
  /** Subreddit names as typed, in order. */
  communities: string[];
  /** The Reddit face lists the communities. */
  showCommunities: boolean;
  /** The DM button's setting, its message as typed. */
  dm: Dm;
  /** Parts showing their sample on the card until they're filled in. */
  placeholders: PlaceholderSlot[];
};

/** The draft a card starts the editor with. */
export const toDraft = (profile: Profile): ProfileDraft => ({
  theme: profile.theme,
  effects: profile.effects,
  nitroEffect: profile.nitroEffect,
  details: {
    displayName: profile.displayName,
    status: profile.status,
    bio: profile.bio,
    age: profile.age === null ? '' : String(profile.age),
    gender: profile.gender,
  },
  hobbies: [...profile.hobbies],
  // A Reddit avatar is fetched fresh on save, so it shows as "use my Reddit avatar".
  avatar: isRedditAvatar(profile.avatar) ? '' : profile.avatar,
  banner: profile.banner?.src ?? '',
  song: profile.song
    ? (songByFile(profile.song.src)?.id ?? CURRENT_SONG)
    : null,
  photos: [...profile.photos],
  gallery: profile.gallery,
  items: profile.items.map((item) => ({
    id: item.id,
    kind: item.kind,
    name: item.name,
    url: item.url,
    desc: item.desc,
    tags: [...item.tags],
    preview: item.preview,
  })),
  played: profile.played.map((game) => ({ ...game })),
  socials: SOCIAL_KINDS.map((kind) => {
    const social = profile.socials.find((entry) => entry.kind === kind);
    return { kind, value: social ? socialInput(social) : '' };
  }),
  communities: profile.communities.map((community) => community.name),
  showCommunities: profile.showCommunities,
  dm: { ...profile.dm },
  placeholders: [...profile.placeholders],
});

/**
 * The editor's Reset: every part back to its placeholder, the Reddit
 * avatar, the default song, and no banner, photos, projects or played games.
 * The look (theme and effects) stays as it is.
 */
export const resetDraft = (draft: ProfileDraft): ProfileDraft => ({
  theme: draft.theme,
  effects: draft.effects,
  nitroEffect: draft.nitroEffect,
  details: {
    displayName: '',
    status: '',
    bio: '',
    age: '',
    gender: '',
  },
  hobbies: [],
  avatar: '',
  banner: '',
  song: DEFAULT_SONG_ID,
  photos: [],
  gallery: false,
  items: [],
  played: [],
  socials: SOCIAL_KINDS.map((kind) => ({ kind, value: '' })),
  communities: [],
  showCommunities: true,
  dm: { mode: 'open', message: '' },
  placeholders: [...PLACEHOLDER_SLOTS],
});

// ---------------------------------------------------------------- reading

/** The most of each list a draft may hold before it isn't read at all. */
const MAX_LIST = 100;

const text = (value: unknown): string | null =>
  typeof value === 'string' ? value : null;

const strings = (value: unknown): string[] | null => {
  if (!Array.isArray(value) || value.length > MAX_LIST) return null;
  const list: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') return null;
    list.push(entry);
  }
  return list;
};

const parseDraftItem = (value: unknown): DraftItem | null => {
  if (!isRecord(value) || !isOneOf(ITEM_KINDS, value.kind)) return null;
  const id = text(value.id);
  const name = text(value.name);
  const url = text(value.url);
  const desc = text(value.desc);
  const tags = strings(value.tags);
  const preview = text(value.preview);
  if (
    id === null ||
    name === null ||
    url === null ||
    desc === null ||
    tags === null ||
    preview === null
  ) {
    return null;
  }
  return { id, kind: value.kind, name, url, desc, tags, preview };
};

const parseDraftPlayed = (value: unknown): DraftPlayed | null => {
  if (!isRecord(value)) return null;
  const id = text(value.id);
  const name = text(value.name);
  const cover = text(value.cover);
  const { rating } = value;
  if (id === null || name === null || cover === null) return null;
  if (typeof rating !== 'number' || !Number.isFinite(rating)) return null;
  return { id, name, cover, rating };
};

/** A draft's played games; an editor from before them sends none. */
const parseDraftPlayedList = (value: unknown): DraftPlayed[] | null => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_LIST) return null;
  const list: DraftPlayed[] = [];
  for (const entry of value) {
    const game = parseDraftPlayed(entry);
    if (!game) return null;
    list.push(game);
  }
  return list;
};

const parseDetails = (value: unknown): DetailsInput | null => {
  if (!isRecord(value)) return null;
  const displayName = text(value.displayName);
  const status = text(value.status);
  const bio = text(value.bio);
  const age = text(value.age);
  const gender = text(value.gender);
  if (
    displayName === null ||
    status === null ||
    bio === null ||
    age === null ||
    gender === null
  ) {
    return null;
  }
  return { displayName, status, bio, age, gender };
};

const parseSocials = (value: unknown): SocialInput[] | null => {
  if (!Array.isArray(value) || value.length > SOCIAL_KINDS.length) return null;
  const links: SocialInput[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || !isOneOf(SOCIAL_KINDS, entry.kind)) return null;
    const kind = entry.kind;
    const link = text(entry.value);
    if (link === null || links.some((known) => known.kind === kind)) {
      return null;
    }
    links.push({ kind, value: link });
  }
  return links;
};

/** A draft from before the DM button starts open, with no message. */
const parseDraftDm = (value: unknown): Dm | null => {
  if (value === undefined) return { mode: 'open', message: '' };
  if (!isRecord(value) || !isOneOf(DM_MODES, value.mode)) return null;
  const message = text(value.message);
  return message === null ? null : { mode: value.mode, message };
};

/**
 * Reads a draft sent by the editor. Returns null when it isn't shaped like
 * one; what's in it is checked by `draftProblems`.
 */
export const parseDraft = (value: unknown): ProfileDraft | null => {
  if (!isRecord(value)) return null;
  const { theme, nitroEffect, effects, song } = value;
  if (!isOneOf(THEME_IDS, theme) || !isOneOf(NITRO_EFFECTS, nitroEffect)) {
    return null;
  }
  if (typeof effects !== 'boolean') return null;
  if (song !== null && typeof song !== 'string') return null;
  const details = parseDetails(value.details);
  const avatar = text(value.avatar);
  const banner = text(value.banner);
  const socials = parseSocials(value.socials);
  const communities = strings(value.communities);
  const dm = parseDraftDm(value.dm);
  const marked = Array.isArray(value.placeholders) ? value.placeholders : [];
  const placeholders = PLACEHOLDER_SLOTS.filter((slot) =>
    marked.includes(slot)
  );
  // An editor opened before hobbies, the gallery or the communities switch
  // existed sends none of them.
  const hobbies = value.hobbies === undefined ? [] : strings(value.hobbies);
  const photos = value.photos === undefined ? [] : strings(value.photos);
  const gallery = value.gallery === undefined ? false : value.gallery;
  const showCommunities =
    value.showCommunities === undefined ? true : value.showCommunities;
  if (!Array.isArray(value.items) || value.items.length > MAX_LIST) return null;
  const items: DraftItem[] = [];
  for (const entry of value.items) {
    const item = parseDraftItem(entry);
    if (!item) return null;
    items.push(item);
  }
  const played = parseDraftPlayedList(value.played);
  if (
    !details ||
    !played ||
    avatar === null ||
    banner === null ||
    !socials ||
    !communities ||
    !hobbies ||
    !photos ||
    typeof gallery !== 'boolean' ||
    typeof showCommunities !== 'boolean' ||
    !dm
  ) {
    return null;
  }
  return {
    theme,
    effects,
    nitroEffect,
    details,
    hobbies,
    avatar,
    banner,
    song,
    photos,
    gallery,
    items,
    played,
    socials,
    communities,
    showCommunities,
    dm,
    placeholders,
  };
};

// ---------------------------------------------------------------- checks

const DETAIL_FIELDS = [
  'displayName',
  'status',
  'bio',
  'age',
  'gender',
] as const;

/** The part of the editor a problem is in. */
export type DraftArea =
  | 'look'
  | 'details'
  | 'pictures'
  | 'gallery'
  | 'song'
  | 'items'
  | 'played'
  | 'socials'
  | 'communities'
  | 'dms';

export type DraftProblem = {
  area: DraftArea;
  /** The field: a details field, an item field, a social site, or 'list'. */
  field: string;
  /** The item it's about, for problems with a project or played game. */
  itemId?: string;
  /** What the owner calls the field, for lists of problems. */
  label: string;
  message: string;
};

/**
 * Everything in a draft that can't be saved, in the editor's order. The
 * card it replaces is needed to tell whether its current song can be kept.
 */
export const draftProblems = (
  draft: ProfileDraft,
  current: Profile
): DraftProblem[] => {
  const problems: DraftProblem[] = [];
  const details = detailsProblems(
    draft.details,
    draft.placeholders.includes('displayName')
  );
  for (const field of DETAIL_FIELDS) {
    const message = details[field];
    if (message) {
      problems.push({
        area: 'details',
        field,
        label: DETAIL_LABELS[field],
        message,
      });
    }
  }
  const hobbies = hobbiesProblem(draft.hobbies);
  if (hobbies) {
    problems.push({
      area: 'details',
      field: 'hobbies',
      label: 'Hobbies',
      message: hobbies,
    });
  }
  if (draft.avatar && !cleanUrl(draft.avatar)) {
    problems.push({
      area: 'pictures',
      field: 'avatar',
      label: 'Avatar',
      message: 'Upload a picture.',
    });
  }
  if (draft.banner && !cleanUrl(draft.banner)) {
    problems.push({
      area: 'pictures',
      field: 'banner',
      label: 'Banner',
      message: 'Upload an image or GIF.',
    });
  }
  if (draft.photos.length > LIMITS.photos) {
    problems.push({
      area: 'gallery',
      field: 'list',
      label: 'Gallery',
      message: `That’s ${draft.photos.length} photos; the limit is ${LIMITS.photos}.`,
    });
  }
  draft.photos.forEach((src, index) => {
    if (cleanUrl(src)) return;
    problems.push({
      area: 'gallery',
      field: 'photo',
      label: `Gallery · Photo ${index + 1}`,
      message: 'Upload a picture or GIF.',
    });
  });
  if (draft.gallery && draft.photos.length === 0) {
    problems.push({
      area: 'gallery',
      field: 'list',
      label: 'Gallery',
      message: 'Add at least one photo, or turn the gallery off.',
    });
  }
  const songOk =
    draft.song === null ||
    (draft.song === CURRENT_SONG
      ? current.song !== null
      : songById(draft.song) !== null);
  if (!songOk) {
    problems.push({
      area: 'song',
      field: 'song',
      label: 'Song',
      message: 'Pick a song from the list.',
    });
  }
  if (draft.items.length > LIMITS.items) {
    problems.push({
      area: 'items',
      field: 'list',
      label: 'Projects',
      message: `That’s ${draft.items.length}; the limit is ${LIMITS.items}.`,
    });
  }
  for (const item of draft.items) {
    const found = itemProblems(item);
    for (const field of ['name', 'url', 'desc', 'tags'] as const) {
      const message = found[field];
      if (!message) continue;
      problems.push({
        area: 'items',
        field,
        itemId: item.id,
        label: `${item.name.trim() || 'New item'} · ${ITEM_LABELS[field]}`,
        message,
      });
    }
    if (item.preview && !cleanUrl(item.preview)) {
      problems.push({
        area: 'items',
        field: 'preview',
        itemId: item.id,
        label: `${item.name.trim() || 'New item'} · Preview`,
        message: 'Upload a picture or GIF.',
      });
    }
  }
  if (draft.played.length > LIMITS.played) {
    problems.push({
      area: 'played',
      field: 'list',
      label: 'Games played',
      message: `That’s ${draft.played.length}; the limit is ${LIMITS.played}.`,
    });
  }
  for (const game of draft.played) {
    const found = playedProblems(game);
    for (const field of ['name', 'rating'] as const) {
      const message = found[field];
      if (!message) continue;
      problems.push({
        area: 'played',
        field,
        itemId: game.id,
        label: `${game.name.trim() || 'New game'} · ${PLAYED_LABELS[field]}`,
        message,
      });
    }
    if (game.cover && !cleanUrl(game.cover)) {
      problems.push({
        area: 'played',
        field: 'cover',
        itemId: game.id,
        label: `${game.name.trim() || 'New game'} · Cover`,
        message: 'Upload a picture or GIF.',
      });
    }
  }
  for (const { kind, value } of draft.socials) {
    const message = socialProblem(kind, value);
    if (message) {
      problems.push({
        area: 'socials',
        field: kind,
        label: SOCIAL_LABELS[kind],
        message,
      });
    }
  }
  const communities = communityListProblem(draft.communities);
  if (communities) {
    problems.push({
      area: 'communities',
      field: 'list',
      label: 'Communities',
      message: communities,
    });
  }
  const dm = dmProblem(draft.dm.message);
  if (dm) {
    problems.push({
      area: 'dms',
      field: 'message',
      label: 'DM message',
      message: dm,
    });
  }
  return problems;
};

// ---------------------------------------------------------------- applying

const songFromDraft = (draft: ProfileDraft, current: Profile): Song | null => {
  if (draft.song === null) return null;
  if (draft.song === CURRENT_SONG) return current.song;
  const pick = songById(draft.song);
  return pick
    ? { title: pick.title, artist: pick.artist, src: pick.file }
    : null;
};

const socialsFromDraft = (
  draft: ProfileDraft,
  current: Profile,
  newId: () => string
): Social[] => {
  const socials: Social[] = [];
  for (const { kind, value } of draft.socials) {
    if (!cleanText(value, LIMITS.url)) continue;
    const known = current.socials.find((social) => social.kind === kind);
    // A box left as it was keeps the link exactly as it's stored.
    if (known && value === socialInput(known)) {
      socials.push(known);
      continue;
    }
    const { handle, url } = socialLink(kind, value);
    if (!handle) continue;
    socials.push({ id: known?.id ?? newId(), kind, handle, url });
  }
  return socials;
};

/**
 * The communities on the list, each once. One already on the card keeps its
 * id and icon; a new one is looked up on Reddit after this.
 */
const communitiesFromDraft = (
  draft: ProfileDraft,
  current: Profile,
  newId: () => string
): Community[] => {
  const known = new Map(
    current.communities.map((community) => [
      community.name.toLowerCase(),
      community,
    ])
  );
  const seen = new Set<string>();
  const list: Community[] = [];
  for (const typed of draft.communities) {
    const name = cleanSubreddit(typed);
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    list.push(known.get(key) ?? { id: newId(), name, desc: '', icon: null });
  }
  return list.slice(0, LIMITS.communities);
};

/** The gallery's photos as the card keeps them: each once, in order. */
const photosFromDraft = (draft: ProfileDraft): string[] => {
  const photos: string[] = [];
  for (const typed of draft.photos) {
    const src = cleanUrl(typed);
    if (src && !photos.includes(src)) photos.push(src);
  }
  return photos.slice(0, LIMITS.photos);
};

const dmFromDraft = (draft: ProfileDraft): Dm => ({
  mode: draft.dm.mode,
  message: cleanLines(draft.dm.message, LIMITS.dm),
});

const itemsFromDraft = (
  draft: ProfileDraft,
  current: Profile,
  newId: () => string
): Item[] => {
  const known = new Set(current.items.map((item) => item.id));
  const used = new Set<string>();
  return draft.items.slice(0, LIMITS.items).map((item) => {
    // A new item, or one sent twice, gets an id of its own.
    const id = known.has(item.id) && !used.has(item.id) ? item.id : newId();
    used.add(id);
    return {
      id,
      kind: item.kind,
      name: cleanText(item.name, LIMITS.name),
      desc: cleanText(item.desc, LIMITS.desc),
      tags: cleanTags(item.tags),
      url: cleanUrl(item.url),
      preview: cleanUrl(item.preview),
    };
  });
};

const playedFromDraft = (
  draft: ProfileDraft,
  current: Profile,
  newId: () => string
): PlayedGame[] => {
  const known = new Set(current.played.map((game) => game.id));
  const used = new Set<string>();
  return draft.played.slice(0, LIMITS.played).flatMap((game) => {
    if (!isRating(game.rating)) return [];
    // A new game, or one sent twice, gets an id of its own.
    const id = known.has(game.id) && !used.has(game.id) ? game.id : newId();
    used.add(id);
    return [
      {
        id,
        name: cleanText(game.name, LIMITS.name),
        cover: cleanUrl(game.cover),
        rating: game.rating,
      },
    ];
  });
};

/**
 * The card a draft makes. Throws `EditError` with the first problem when it
 * can't be saved. `draft.avatar` is used as it is, so the server swaps an
 * empty one for the owner's Reddit avatar first.
 */
export const applyDraft = (
  current: Profile,
  draft: ProfileDraft,
  newId: () => string
): Profile => {
  const [problem] = draftProblems(draft, current);
  if (problem) throw new EditError(labelled(problem.label, problem.message));
  const { details } = draft;
  const banner = cleanUrl(draft.banner);
  const profile: Profile = {
    ...current,
    theme: draft.theme,
    effects: draft.effects,
    nitroEffect: draft.nitroEffect,
    displayName: cleanText(details.displayName, LIMITS.name),
    status: cleanText(details.status, LIMITS.status),
    bio: cleanLines(details.bio, LIMITS.bio),
    age: cleanAge(cleanText(details.age, 8)),
    gender: cleanText(details.gender, LIMITS.gender),
    hobbies: cleanHobbies(draft.hobbies),
    avatar: cleanUrl(draft.avatar),
    banner: banner ? { src: banner } : null,
    song: songFromDraft(draft, current),
    photos: photosFromDraft(draft),
    gallery: draft.gallery,
    items: itemsFromDraft(draft, current, newId),
    played: playedFromDraft(draft, current, newId),
    socials: socialsFromDraft(draft, current, newId),
    communities: communitiesFromDraft(draft, current, newId),
    showCommunities: draft.showCommunities,
    dm: dmFromDraft(draft),
    placeholders: draft.placeholders,
  };
  // A part that's been filled in no longer shows its sample.
  return { ...profile, placeholders: keptPlaceholders(profile) };
};

// ---------------------------------------------------------------- preview

/** What an item still being named shows as in the preview. */
const NEW_NAMES: Record<ItemKind, string> = {
  app: 'New app',
  game: 'New game',
  tool: 'New tool',
};

/** What the preview knows that the draft doesn't hold itself. */
export type PreviewExtras = {
  /** The owner's Reddit avatar, shown while the draft's avatar is empty. */
  redditAvatar: string;
  /** Subreddit icons looked up while editing, by lower-case name. */
  icons: ReadonlyMap<string, string>;
};

/**
 * The card as the draft would look, for the live preview. Unlike
 * `applyDraft` it never refuses: text is cut to fit, an item still being
 * named shows as "New …", and new communities show the icon looked up for
 * them so far.
 */
export const previewProfile = (
  current: Profile,
  draft: ProfileDraft,
  extras: PreviewExtras
): Profile => {
  const { details } = draft;
  const banner = cleanUrl(draft.banner);
  const known = new Map(
    current.communities.map((community) => [
      community.name.toLowerCase(),
      community,
    ])
  );
  const seen = new Set<string>();
  const communities: Community[] = [];
  for (const typed of draft.communities) {
    const name = cleanSubreddit(typed);
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    communities.push(
      known.get(key) ?? {
        id: `preview-${key}`,
        name,
        desc: '',
        icon: extras.icons.get(key) ?? null,
      }
    );
  }
  return {
    ...current,
    theme: draft.theme,
    effects: draft.effects,
    nitroEffect: draft.nitroEffect,
    displayName:
      cleanText(details.displayName, LIMITS.name) ||
      (draft.placeholders.includes('displayName')
        ? ''
        : current.username || 'Redditor'),
    status: cleanText(details.status, LIMITS.status),
    bio: cleanLines(details.bio, LIMITS.bio),
    age: cleanAge(cleanText(details.age, 8)),
    gender: cleanText(details.gender, LIMITS.gender),
    hobbies: cleanHobbies(draft.hobbies),
    avatar: cleanUrl(draft.avatar) || extras.redditAvatar,
    banner: banner ? { src: banner } : null,
    song: songFromDraft(draft, current),
    photos: photosFromDraft(draft),
    gallery: draft.gallery,
    items: draft.items.slice(0, LIMITS.items).map((item) => ({
      id: item.id,
      kind: item.kind,
      name: cleanText(item.name, LIMITS.name) || NEW_NAMES[item.kind],
      desc: cleanText(item.desc, LIMITS.desc),
      tags: cleanTags(item.tags),
      url: cleanUrl(item.url),
      preview: cleanUrl(item.preview),
    })),
    // A game not rated yet shows empty stars.
    played: draft.played.slice(0, LIMITS.played).map((game) => ({
      id: game.id,
      name: cleanText(game.name, LIMITS.name) || 'New game',
      cover: cleanUrl(game.cover),
      rating: isRating(game.rating) ? game.rating : 0,
    })),
    socials: draft.socials.flatMap(({ kind, value }): Social[] => {
      if (socialProblem(kind, value) || !cleanText(value, LIMITS.url)) {
        return [];
      }
      const { handle, url } = socialLink(kind, value);
      return handle ? [{ id: `preview-${kind}`, kind, handle, url }] : [];
    }),
    communities: communities.slice(0, LIMITS.communities),
    showCommunities: draft.showCommunities,
    dm: dmFromDraft(draft),
    placeholders: draft.placeholders,
  };
};
