import { useContext, useMemo, useState } from 'react';
import { navigateTo } from '@devvit/web/client';
import {
  PLACEHOLDER_SOCIALS,
  PLACEHOLDER_TEXT,
  SOCIAL_LABELS,
  dmLink,
  dmNote,
  fitsContent,
  showsPlaceholder,
  showsRedditStats,
  type Community,
  type Item,
  type ItemKind,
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

// The card has two sides. The front shows who the owner is: their details,
// song, socials and the communities they moderate. The back lists their
// apps, games and tools, one tab per kind, and only exists when there are
// some.

export type Tab = 'apps' | 'games' | 'tools';
export type EntryKind = ItemKind | 'community';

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
  /** The back's tabs: only kinds that have something in them. */
  tabs: TabInfo[];
  tab: Tab;
  rows: Pager<Entry>;
  socials: {
    all: SocialEntry[];
    visible: SocialEntry[];
    hasMore: boolean;
    moreLabel: string;
    moreAria: string;
    cycle: () => void;
  };
  /** The front's communities, a page at a time. */
  communities: Pager<Entry>;
  detail: Entry | null;
  openEntry: (entry: Entry) => void;
  back: () => void;
  /** Follows the entry's link (Play / Open / Use / Visit). */
  activate: (entry: Entry) => void;
  song: SongState | null;
  effects: boolean;
  /** Whether there's a back to flip to (any apps, games or tools). */
  canFlip: boolean;
  /** The "Redditor since" panel's numbers, when the front has room for it. */
  stats: RedditStats | null;
  /** The card is only as tall as what's on it; see `fitsContent`. */
  fit: boolean;
  flipped: boolean;
  flip: () => void;
  /** What the back holds, for the front's flip button: "Apps & games". */
  backLabel: string;
  /** The front's DM button and the popup it opens. */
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
};

/**
 * Lets a page around the card turn it over and open an item: the editor's
 * preview, which follows what's being edited. Without it the card keeps
 * its own state.
 */
export type CardControl = {
  side: 'front' | 'back';
  /** The card's own flip button was pressed. */
  onFlip: () => void;
  /** An app, game or tool to show open on the back. */
  focus?: string | null;
  /** Shows the DM popup open, for the editor's DMs tab. */
  dm?: boolean;
};

export type CardOptions = {
  pageSize?: number;
  communityPageSize?: number;
  socialPageSize?: number;
  control?: CardControl | undefined;
};

export const TAB_LABELS: Record<Tab, string> = {
  apps: 'Apps',
  games: 'Games',
  tools: 'Tools',
};

const NOUNS: Record<Tab, Noun> = {
  apps: { one: 'app', many: 'apps' },
  games: { one: 'game', many: 'games' },
  tools: { one: 'tool', many: 'tools' },
};
const COMMUNITY_NOUN: Noun = { one: 'community', many: 'communities' };

const TABS: readonly Tab[] = ['apps', 'games', 'tools'];
const TAB_KIND: Record<Tab, ItemKind> = {
  apps: 'app',
  games: 'game',
  tools: 'tool',
};
const KIND_TAB: Record<ItemKind, Tab> = {
  app: 'apps',
  game: 'games',
  tool: 'tools',
};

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
  flipped: boolean;
  /** The DM popup is showing. */
  dm: boolean;
};

/** "Apps", "Apps & games", or "Apps & more" when all three kinds are there. */
const backLabelFor = (tabs: readonly Tab[]): string => {
  const [first, second] = tabs;
  if (!first) return '';
  if (!second) return TAB_LABELS[first];
  if (tabs.length === 2) {
    return `${TAB_LABELS[first]} & ${TAB_LABELS[second].toLowerCase()}`;
  }
  return `${TAB_LABELS[first]} & more`;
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
    communityPageSize = 2,
    socialPageSize = 5,
    control,
  } = options;
  const [view, setView] = useState<View>({
    tab: 'apps',
    page: 0,
    communityPage: 0,
    socialPage: 0,
    open: null,
    flipped: false,
    dm: false,
  });
  const song = useSong(profile.song);
  const loadedStats = useContext(RedditStatsContext);
  const stats = loadedStats && showsRedditStats(profile) ? loadedStats : null;
  const sampleCommunity = showsPlaceholder(profile, 'communities');
  const sampleSocials = showsPlaceholder(profile, 'socials');

  const entries = useMemo(
    () => ({
      apps: profile.items
        .filter((item) => item.kind === TAB_KIND.apps)
        .map(itemEntry),
      games: profile.items
        .filter((item) => item.kind === TAB_KIND.games)
        .map(itemEntry),
      tools: profile.items
        .filter((item) => item.kind === TAB_KIND.tools)
        .map(itemEntry),
      communities: sampleCommunity
        ? [PLACEHOLDER_COMMUNITY]
        : profile.communities.map(communityEntry),
    }),
    [profile.items, profile.communities, sampleCommunity]
  );
  const socials = useMemo(
    () =>
      sampleSocials
        ? PLACEHOLDER_SOCIAL_ENTRIES
        : profile.socials.map(socialEntry),
    [profile.socials, sampleSocials]
  );

  // Only kinds with something in them get a tab; no tabs means no back.
  const tabIds = TABS.filter((id) => entries[id].length > 0);
  const canFlip = tabIds.length > 0;
  const all = [...entries.apps, ...entries.games, ...entries.tools];
  // An item the page around the card points at opens on its own tab.
  const focused = control?.focus
    ? all.find((entry) => entry.id === control.focus)
    : undefined;
  const focusedTab =
    focused && focused.kind !== 'community' ? KIND_TAB[focused.kind] : null;
  const tab =
    focusedTab ??
    (tabIds.includes(view.tab) ? view.tab : (tabIds[0] ?? 'apps'));
  const flipped = canFlip && (control ? control.side === 'back' : view.flipped);

  const rows = makePager(
    entries[tab],
    pageSize,
    view.page,
    NOUNS[tab],
    (page) => setView((current) => ({ ...current, page }))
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

  const detail = focused ?? all.find((entry) => entry.id === view.open) ?? null;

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
    detail,
    openEntry: (entry) =>
      setView((current) => ({ ...current, open: entry.id })),
    back: () => setView((current) => ({ ...current, open: null })),
    activate: (entry) => openUrl(entry.url),
    song,
    effects: profile.effects,
    canFlip,
    stats,
    fit: fitsContent(profile, stats !== null),
    dm: {
      ...dmNote(profile),
      showing: !flipped && (control?.dm ?? view.dm),
      show: () => setView((current) => ({ ...current, dm: true })),
      hide: () => setView((current) => ({ ...current, dm: false })),
      send: () => openUrl(dmLink(profile.username)),
    },
    flipped,
    // Turning over closes any open item, so the back starts on its list.
    flip: () => {
      setView((current) => ({
        ...current,
        flipped: !current.flipped,
        open: null,
        dm: false,
      }));
      control?.onFlip();
    },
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
