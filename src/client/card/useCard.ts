import { useContext, useMemo, useState } from 'react';
import { navigateTo } from '@devvit/web/client';
import {
  PLACEHOLDER_SOCIALS,
  PLACEHOLDER_TEXT,
  SOCIAL_LABELS,
  accountAge,
  daysToCakeDay,
  dmLink,
  dmNote,
  isCakeDay,
  ratingText,
  showsGallery,
  showsPlaceholder,
  type Community,
  type Item,
  type ItemKind,
  type PlayedGame,
  type Profile,
  type RedditStats,
  type Social,
  type SocialKind,
} from '../../shared/profile';
import {
  clampPage,
  pageCount,
  pageSlice,
  rangeLabel,
  type Noun,
} from '../../shared/paging';
import { copyHandle, openUrl } from './links';
import { RedditStatsContext } from './stats';
import { useSong, type SongState } from './useSong';

// The card has three faces, turned over one after another, always the same
// way round. The profile shows who the owner is: their details, then their
// hobbies, socials and song, or a gallery of photos in their place. The
// next has two tabs: Projects (the apps, games and tools they made, in one
// list) and Games played (games they play, rated out of five). A tab with
// nothing in it isn't there, and with neither the face is skipped. The
// Reddit face shows their Reddit stats and the communities they moderate,
// unless they've hidden them.

export type FaceId = 'profile' | 'stuff' | 'reddit';

/** The two physical sides of the card: what each shows, and how far it's turned. */
export type Turn = {
  /** Half-turns so far; even shows the first side, odd the second. */
  count: number;
  sides: readonly [FaceId, FaceId];
};

export type Tab = 'projects' | 'played';
export type EntryKind = ItemKind | 'community';

/** A game the owner plays, ready to render as a tile. */
export type PlayedEntry = {
  id: string;
  name: string;
  /** Its cover; empty shows a game icon. */
  cover: string;
  /** Half stars, 0.5 to 5; 0 while it's being added in the editor. */
  rating: number;
  /** "4.5" */
  score: string;
  /** "Rated 4.5 out of 5" */
  ratingLabel: string;
};

/** One row in a list: an app, game, tool or subreddit, ready to render. */
export type Entry = {
  id: string;
  kind: EntryKind;
  kindLabel: string;
  name: string;
  /** The line under the name in a list: an item's summary, or its kind. */
  sub: string;
  desc: string;
  tags: string[];
  url: string;
  preview: string;
  /** A subreddit's own icon; '' for everything else, or when it has none. */
  icon: string;
  /** Button text: Open, Play, Use or Visit. */
  cta: string;
  /** A new card's sample community: dotted, and a tap does nothing. */
  placeholder: boolean;
};

/** A hobby chip, or the sample one a new card shows. */
export type Hobby = { label: string; placeholder: boolean };

export type SocialEntry = {
  id: string;
  kind: SocialKind;
  label: string;
  handle: string;
  aria: string;
  open: () => void;
  /** A new card's sample link: dotted, and a tap does nothing. */
  placeholder: boolean;
};

/**
 * The profile face's photo gallery, one photo at a time, from the first to
 * the last.
 */
export type GalleryState = {
  photos: string[];
  /** The photo showing. */
  index: number;
  /** "2 / 5" */
  label: string;
  /** The first photo is showing: there's none before it. */
  atStart: boolean;
  /** The last photo is showing: there's none after it. */
  atEnd: boolean;
  prev: () => void;
  next: () => void;
  goTo: (index: number) => void;
};

export type Pager<T> = {
  items: T[];
  page: number;
  pages: number;
  /** "1–3 of 5 games" */
  countLabel: string;
  /** "1 / 2" */
  pageLabel: string;
  hasPager: boolean;
  atStart: boolean;
  atEnd: boolean;
  prev: () => void;
  next: () => void;
};

export type TabInfo = {
  id: Tab;
  label: string;
  active: boolean;
  select: () => void;
};

export type CardState = {
  /** The second face's tabs: only those with something in them. */
  tabs: TabInfo[];
  tab: Tab;
  /** The Projects tab's apps, games and tools, a page at a time. */
  rows: Pager<Entry>;
  /** The Games played tab's games, a page at a time. */
  played: Pager<PlayedEntry>;
  /** The open tab's pager, for the count and page buttons under it. */
  pager: Pager<unknown>;
  socials: {
    all: SocialEntry[];
    visible: SocialEntry[];
    hasMore: boolean;
    moreLabel: string;
    moreAria: string;
    cycle: () => void;
  };
  /** The Reddit face's communities, a page at a time. */
  communities: Pager<Entry>;
  hobbies: Hobby[];
  /** The photo gallery, when it takes the hobbies, socials and song's place. */
  gallery: GalleryState | null;
  detail: Entry | null;
  openEntry: (entry: Entry) => void;
  back: () => void;
  /** Follows the entry's link (Play / Open / Use / Visit). */
  activate: (entry: Entry) => void;
  song: SongState | null;
  effects: boolean;
  /** The "Redditor since" panel's numbers, when Reddit sent them. */
  stats: RedditStats | null;
  /** Today is the owner's cake day. */
  cakeDay: boolean;
  /** How old the owner's account is: "7 yrs 9 mos"; '' without stats. */
  accountAge: string;
  /** Days to the owner's next cake day, 0 on it; null without stats. */
  daysToCakeDay: number | null;
  /** The popup the Reddit face's trophies open, listing all of them. */
  trophyCase: {
    showing: boolean;
    show: () => void;
    hide: () => void;
  };
  /** The faces the card has, in the order it turns to them. */
  faces: FaceId[];
  /** The face toward the viewer. */
  face: FaceId;
  turn: Turn;
  /** Turns the card over to `face`, the same way round as always. */
  goTo: (face: FaceId) => void;
  /** A face's name on its button: "Profile", "Projects & games", "Reddit". */
  faceLabel: (face: FaceId) => string;
  /** What the second face holds: "Projects & games". */
  backLabel: string;
  /** The profile's DM button and the popup it opens. */
  dm: {
    open: boolean;
    /** The popup's message: the owner's own, or a default. */
    text: string;
    /** The message is the owner's own words. */
    own: boolean;
    showing: boolean;
    show: () => void;
    hide: () => void;
    /** Opens a DM to the owner on Reddit. */
    send: () => void;
  };
  /** The About text, and the popup its "Read more" opens with all of it. */
  about: {
    text: string;
    showing: boolean;
    show: () => void;
    hide: () => void;
  };
};

/**
 * Lets a page around the card turn it over and open an item: the editor's
 * preview, which follows what's being edited. Without it the card keeps
 * its own state.
 */
export type CardControl = {
  face: FaceId;
  /** One of the card's own face buttons was pressed. */
  onFlip: () => void;
  /**
   * A project to show open on the second face, or a played game to show
   * that face's Games played page with it on.
   */
  focus?: string | null;
  /** The second face's tab to show, for the editor tab that changes it. */
  tab?: Tab | null;
  /** Shows the DM popup open, for the editor's DMs tab. */
  dm?: boolean;
  /** The gallery photo to show, for the editor's gallery tab. */
  photo?: number | null;
};

export type CardOptions = {
  pageSize?: number;
  /** Played games per page: four, two by two. */
  playedPageSize?: number;
  communityPageSize?: number;
  socialPageSize?: number;
  control?: CardControl | undefined;
};

export const TAB_LABELS: Record<Tab, string> = {
  projects: 'Projects',
  played: 'Games played',
};

const NOUNS: Record<Tab, Noun> = {
  projects: { one: 'project', many: 'projects' },
  played: { one: 'game', many: 'games' },
};
const COMMUNITY_NOUN: Noun = { one: 'community', many: 'communities' };

const TABS: readonly Tab[] = ['projects', 'played'];

const KIND_TEXT: Record<EntryKind, { label: string; cta: string }> = {
  app: { label: 'App', cta: 'Open' },
  game: { label: 'Game', cta: 'Play' },
  tool: { label: 'Tool', cta: 'Use' },
  community: { label: 'Community', cta: 'Visit' },
};

const itemEntry = (item: Item): Entry => {
  const text = KIND_TEXT[item.kind];
  return {
    id: item.id,
    kind: item.kind,
    kindLabel: text.label,
    name: item.name,
    sub: item.desc || text.label,
    desc: item.desc,
    tags: item.tags,
    url: item.url,
    preview: item.preview,
    icon: '',
    cta: item.url ? text.cta : 'Soon',
    placeholder: false,
  };
};

const playedEntry = (game: PlayedGame): PlayedEntry => ({
  id: game.id,
  name: game.name,
  cover: game.cover,
  rating: game.rating,
  score: game.rating > 0 ? ratingText(game.rating) : '–',
  ratingLabel:
    game.rating > 0
      ? `Rated ${ratingText(game.rating)} out of 5`
      : 'Not rated yet',
});

const communityEntry = (community: Community): Entry => {
  const text = KIND_TEXT.community;
  return {
    id: community.id,
    kind: 'community',
    kindLabel: text.label,
    name: `r/${community.name}`,
    sub: community.desc || 'Reddit community',
    desc: community.desc
      ? `${community.desc}. Come say hi in r/${community.name}.`
      : `A community I hang out in. Come say hi in r/${community.name}.`,
    tags: ['Reddit'],
    url: `https://www.reddit.com/r/${community.name}/`,
    preview: '',
    icon: community.icon ?? '',
    cta: text.cta,
    placeholder: false,
  };
};

/** The community a new card shows until the owner adds theirs. */
const PLACEHOLDER_COMMUNITY: Entry = {
  id: 'placeholder-community',
  kind: 'community',
  kindLabel: KIND_TEXT.community.label,
  name: PLACEHOLDER_TEXT.community,
  sub: '',
  desc: '',
  tags: [],
  url: '',
  preview: '',
  icon: '',
  cta: '',
  placeholder: true,
};

const noop = () => undefined;

/** The links a new card shows until the owner adds theirs. */
const PLACEHOLDER_SOCIAL_ENTRIES: SocialEntry[] = PLACEHOLDER_SOCIALS.map(
  (kind) => ({
    id: `placeholder-${kind}`,
    kind,
    label: SOCIAL_LABELS[kind],
    handle: '',
    aria: `${SOCIAL_LABELS[kind]}: sample link`,
    open: noop,
    placeholder: true,
  })
);

const socialEntry = (social: Social): SocialEntry => {
  const label = SOCIAL_LABELS[social.kind];
  return {
    id: social.id,
    kind: social.kind,
    label,
    handle: social.handle,
    aria: `${label}: ${social.handle}`,
    open: () =>
      social.url ? navigateTo(social.url) : copyHandle(label, social.handle),
    placeholder: false,
  };
};

type View = {
  tab: Tab;
  page: number;
  communityPage: number;
  socialPage: number;
  open: string | null;
  /** The DM popup is showing. */
  dm: boolean;
  /** The About popup is showing. */
  about: boolean;
  /** The trophy case is showing. */
  trophies: boolean;
  /** The gallery photo showing. */
  photo: number;
};

/** The face on the side toward the viewer. */
const shownOf = (turn: Turn): FaceId =>
  turn.count % 2 === 0 ? turn.sides[0] : turn.sides[1];

/** One more half-turn, with `face` put on the side coming round. */
const turnTo = (turn: Turn, face: FaceId): Turn => {
  const count = turn.count + 1;
  return {
    count,
    sides: count % 2 === 0 ? [face, turn.sides[1]] : [turn.sides[0], face],
  };
};

/** The sample hobby a new card shows until the owner adds theirs. */
const PLACEHOLDER_HOBBIES: Hobby[] = [
  { label: PLACEHOLDER_TEXT.hobbies, placeholder: true },
];

/** The second face's tabs that have something in them, in order. */
const tabsOf = (profile: Profile): Tab[] =>
  TABS.filter((id) =>
    id === 'projects' ? profile.items.length > 0 : profile.played.length > 0
  );

/** The faces a card has, in the order it turns through them. */
const facesFor = (tabs: readonly Tab[]): FaceId[] =>
  tabs.length > 0 ? ['profile', 'stuff', 'reddit'] : ['profile', 'reddit'];

/** A face's name on the card's buttons and in the editor: "Projects". */
const faceLabelFor = (face: FaceId, tabs: readonly Tab[]): string =>
  face === 'profile'
    ? 'Profile'
    : face === 'reddit'
      ? 'Reddit'
      : backLabelFor(tabs);

/** The faces `profile`'s card has, each with its name, for the editor's preview. */
export const cardFaces = (
  profile: Profile
): { face: FaceId; label: string }[] => {
  const tabs = tabsOf(profile);
  return facesFor(tabs).map((face) => ({
    face,
    label: faceLabelFor(face, tabs),
  }));
};

/** "Projects", "Games played", or "Projects & games" with both. */
const backLabelFor = (tabs: readonly Tab[]): string => {
  const [first, second] = tabs;
  if (!first) return '';
  return second ? 'Projects & games' : TAB_LABELS[first];
};

/** Builds a pager over `list`, with its page stored by the caller. */
export const makePager = <T>(
  list: readonly T[],
  size: number,
  rawPage: number,
  noun: Noun,
  setPage: (page: number) => void
): Pager<T> => {
  const pages = pageCount(list.length, size);
  const page = clampPage(rawPage, list.length, size);
  return {
    items: pageSlice(list, page, size),
    page,
    pages,
    countLabel: rangeLabel(page, size, list.length, noun),
    pageLabel: `${page + 1} / ${pages}`,
    hasPager: pages > 1,
    atStart: page === 0,
    atEnd: page === pages - 1,
    prev: () => setPage(Math.max(0, page - 1)),
    next: () => setPage(Math.min(pages - 1, page + 1)),
  };
};

export const useCard = (
  profile: Profile,
  options: CardOptions = {}
): CardState => {
  const {
    pageSize = 3,
    playedPageSize = 4,
    communityPageSize = 3,
    socialPageSize = 5,
    control,
  } = options;
  const [view, setView] = useState<View>({
    tab: 'projects',
    page: 0,
    communityPage: 0,
    socialPage: 0,
    open: null,
    dm: false,
    about: false,
    trophies: false,
    photo: 0,
  });
  // The gallery takes the place of the hobbies, socials and song, so the
  // song doesn't load while it's on.
  const galleryOn = showsGallery(profile);
  const song = useSong(galleryOn ? null : profile.song);
  const stats = useContext(RedditStatsContext);
  // When the card opened: a cake day doesn't end while someone's looking.
  const [openedAt] = useState(() => Date.now());
  const showCommunities = profile.showCommunities;
  const sampleCommunity =
    showCommunities && showsPlaceholder(profile, 'communities');
  const sampleSocials = !galleryOn && showsPlaceholder(profile, 'socials');

  const entries = useMemo(
    () => ({
      projects: profile.items.map(itemEntry),
      played: profile.played.map(playedEntry),
      communities: !showCommunities
        ? []
        : sampleCommunity
          ? [PLACEHOLDER_COMMUNITY]
          : profile.communities.map(communityEntry),
    }),
    [
      profile.items,
      profile.played,
      profile.communities,
      showCommunities,
      sampleCommunity,
    ]
  );
  const socials = useMemo(
    () =>
      galleryOn
        ? []
        : sampleSocials
          ? PLACEHOLDER_SOCIAL_ENTRIES
          : profile.socials.map(socialEntry),
    [profile.socials, galleryOn, sampleSocials]
  );

  // Only lists with something in them get a tab; no tabs, no second face.
  const tabIds = TABS.filter((id) => entries[id].length > 0);
  const faces = facesFor(tabIds);

  // The page around the card picks the face, or the card's own buttons do.
  // Either way the card makes one more half-turn, the same way round, with
  // the new face on the side coming into view.
  const [savedTurn, setTurn] = useState<Turn>(() => ({
    count: 0,
    sides: [
      control && faces.includes(control.face) ? control.face : 'profile',
      'profile',
    ],
  }));
  const showing = shownOf(savedTurn);
  const wanted = control ? control.face : showing;
  const target = faces.includes(wanted) ? wanted : 'profile';
  const turn = target === showing ? savedTurn : turnTo(savedTurn, target);
  if (turn !== savedTurn) setTurn(turn);
  const face = shownOf(turn);
  // A project the page around the card points at opens on Projects; a
  // played game turns Games played to the page it's on.
  const focus = control?.focus ?? null;
  const focused = focus
    ? entries.projects.find((entry) => entry.id === focus)
    : undefined;
  const focusedGame = focus
    ? entries.played.findIndex((game) => game.id === focus)
    : -1;
  const focusedTab: Tab | null = focused
    ? 'projects'
    : focusedGame >= 0
      ? 'played'
      : null;
  const wantedTab = control?.tab ?? view.tab;
  const tab =
    focusedTab ??
    (tabIds.includes(wantedTab) ? wantedTab : (tabIds[0] ?? 'projects'));

  const setPage = (page: number) =>
    setView((current) => ({ ...current, page }));
  const rows = makePager(
    entries.projects,
    pageSize,
    view.page,
    NOUNS.projects,
    setPage
  );
  const played = makePager(
    entries.played,
    playedPageSize,
    focusedGame >= 0 ? Math.floor(focusedGame / playedPageSize) : view.page,
    NOUNS.played,
    setPage
  );
  const communities = makePager(
    entries.communities,
    communityPageSize,
    view.communityPage,
    COMMUNITY_NOUN,
    (communityPage) => setView((current) => ({ ...current, communityPage }))
  );

  const socialPages = pageCount(socials.length, socialPageSize);
  const socialPage = clampPage(view.socialPage, socials.length, socialPageSize);
  const socialsLeft = socials.length - (socialPage + 1) * socialPageSize;

  const detail =
    focused ?? entries.projects.find((entry) => entry.id === view.open) ?? null;

  const photos = galleryOn ? profile.photos : [];
  const photoCount = photos.length;
  // It stops at the first and the last photo.
  const clampPhoto = (index: number) =>
    Math.max(0, Math.min(photoCount - 1, index));
  const photo = clampPhoto(control?.photo ?? view.photo);
  const setPhoto = (index: number) =>
    setView((current) => ({ ...current, photo: clampPhoto(index) }));
  const gallery: GalleryState | null =
    photoCount > 0
      ? {
          photos,
          index: photo,
          label: `${photo + 1} / ${photoCount}`,
          atStart: photo === 0,
          atEnd: photo === photoCount - 1,
          prev: () => setPhoto(photo - 1),
          next: () => setPhoto(photo + 1),
          goTo: setPhoto,
        }
      : null;

  return {
    tabs: tabIds.map((id) => ({
      id,
      label: TAB_LABELS[id],
      active: id === tab,
      select: () =>
        setView((current) => ({ ...current, tab: id, page: 0, open: null })),
    })),
    tab,
    rows,
    played,
    pager: tab === 'played' ? played : rows,
    socials: {
      all: socials,
      visible: pageSlice(socials, socialPage, socialPageSize),
      hasMore: socials.length > socialPageSize,
      moreLabel: socialsLeft > 0 ? `+${socialsLeft}` : '←',
      moreAria:
        socialsLeft > 0
          ? `Show ${socialsLeft} more socials`
          : 'Show the first socials',
      cycle: () =>
        setView((current) => ({
          ...current,
          socialPage: (socialPage + 1) % socialPages,
        })),
    },
    communities,
    hobbies: galleryOn
      ? []
      : showsPlaceholder(profile, 'hobbies')
        ? PLACEHOLDER_HOBBIES
        : profile.hobbies.map((label) => ({ label, placeholder: false })),
    gallery,
    detail,
    openEntry: (entry) =>
      setView((current) => ({ ...current, open: entry.id })),
    back: () => setView((current) => ({ ...current, open: null })),
    activate: (entry) => openUrl(entry.url),
    song,
    effects: profile.effects,
    stats,
    cakeDay: stats !== null && isCakeDay(stats.joined, new Date(openedAt)),
    accountAge: stats ? accountAge(stats.joined, new Date(openedAt)) : '',
    daysToCakeDay: stats
      ? daysToCakeDay(stats.joined, new Date(openedAt))
      : null,
    trophyCase: {
      showing: face === 'reddit' && view.trophies,
      show: () => setView((current) => ({ ...current, trophies: true })),
      hide: () => setView((current) => ({ ...current, trophies: false })),
    },
    dm: {
      ...dmNote(profile),
      showing: face === 'profile' && (control?.dm ?? view.dm),
      // One popup at a time: opening one puts the other away.
      show: () =>
        setView((current) => ({ ...current, dm: true, about: false })),
      hide: () => setView((current) => ({ ...current, dm: false })),
      send: () => openUrl(dmLink(profile.username)),
    },
    about: {
      text: profile.bio,
      showing: face === 'profile' && view.about && !(control?.dm ?? view.dm),
      show: () =>
        setView((current) => ({ ...current, about: true, dm: false })),
      hide: () => setView((current) => ({ ...current, about: false })),
    },
    faces,
    face,
    turn,
    // Turning over closes any open project, so the second face starts on
    // its list.
    goTo: (next) => {
      setTurn((current) =>
        shownOf(current) === next ? current : turnTo(current, next)
      );
      setView((current) => ({
        ...current,
        open: null,
        dm: false,
        about: false,
        trophies: false,
      }));
      control?.onFlip();
    },
    faceLabel: (shown) => faceLabelFor(shown, tabIds),
    backLabel: backLabelFor(tabIds),
  };
};

/** A detail badge, or the sample one a new card shows instead of them. */
export type FactKind = 'age' | 'gender' | 'placeholder';

/** One of the owner's optional details, shown as a badge. */
export type Fact = {
  kind: FactKind;
  /** "Age" or "Gender". */
  title: string;
  /** The bare value, like "24". */
  value: string;
  /** What the badge shows, like "24 y/o". */
  label: string;
};

/**
 * Age and gender, in that order, skipping the empty ones. A new card with
 * neither shows one sample badge.
 */
export const profileFacts = (profile: Profile): Fact[] => {
  if (showsPlaceholder(profile, 'tags')) {
    return [
      {
        kind: 'placeholder',
        title: 'User tags',
        value: '',
        label: PLACEHOLDER_TEXT.tags,
      },
    ];
  }
  const facts: Fact[] = [];
  if (profile.age !== null) {
    const value = String(profile.age);
    facts.push({ kind: 'age', title: 'Age', value, label: `${value} y/o` });
  }
  if (profile.gender) {
    facts.push({
      kind: 'gender',
      title: 'Gender',
      value: profile.gender,
      label: profile.gender,
    });
  }
  return facts;
};
