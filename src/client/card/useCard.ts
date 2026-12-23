import { useMemo, useState } from 'react';
import { navigateTo } from '@devvit/web/client';
import {
  SOCIAL_LABELS,
  type Community,
  type Item,
  type ItemKind,
  type Profile,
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
import { useSong, type SongState } from './useSong';

export type ListTab = 'apps' | 'games' | 'tools';
export type Tab = ListTab | 'links';
export type EntryKind = ItemKind | 'community';

/** One row in a list: an app, game, tool or subreddit, ready to render. */
export type Entry = {
  id: string;
  kind: EntryKind;
  kindLabel: string;
  name: string;
  sub: string;
  desc: string;
  tags: string[];
  url: string;
  preview: string;
  /** Button text: Open, Play, Use or Visit. */
  cta: string;
  /** Caption for the live preview box when there is no screenshot. */
  hint: string;
};

export type SocialEntry = {
  id: string;
  kind: SocialKind;
  label: string;
  handle: string;
  aria: string;
  open: () => void;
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
  tabs: TabInfo[];
  tab: Tab;
  isLinks: boolean;
  rows: Pager<Entry>;
  socials: {
    all: SocialEntry[];
    visible: SocialEntry[];
    hasMore: boolean;
    moreLabel: string;
    moreAria: string;
    cycle: () => void;
  };
  communities: Entry[];
  detail: Entry | null;
  openEntry: (entry: Entry) => void;
  back: () => void;
  /** Follows the entry's link (Play / Open / Use / Visit). */
  activate: (entry: Entry) => void;
  song: SongState | null;
  effects: boolean;
};

export type CardOptions = {
  pageSize?: number;
  linkPageSize?: number;
  socialPageSize?: number;
  /** Holo keeps its links on the back of the card instead of in a tab. */
  linksTab?: boolean;
};

export const TAB_LABELS: Record<Tab, string> = {
  apps: 'Apps',
  games: 'Games',
  tools: 'Tools',
  links: 'Links',
};

const NOUNS: Record<Tab, Noun> = {
  apps: { one: 'app', many: 'apps' },
  games: { one: 'game', many: 'games' },
  tools: { one: 'tool', many: 'tools' },
  links: { one: 'community', many: 'communities' },
};

const LIST_TABS: readonly ListTab[] = ['apps', 'games', 'tools'];
const TAB_KIND: Record<ListTab, ItemKind> = {
  apps: 'app',
  games: 'game',
  tools: 'tool',
};

const KIND_TEXT: Record<
  EntryKind,
  { label: string; cta: string; hint: string }
> = {
  app: { label: 'App', cta: 'Open', hint: 'Tap Open to try it live' },
  game: { label: 'Game', cta: 'Play', hint: 'Tap Play to jump in' },
  tool: { label: 'Tool', cta: 'Use', hint: 'Tap Use to try it' },
  community: {
    label: 'Community',
    cta: 'Visit',
    hint: 'Tap Visit to see the community',
  },
};

const itemEntry = (item: Item): Entry => {
  const text = KIND_TEXT[item.kind];
  return {
    id: item.id,
    kind: item.kind,
    kindLabel: text.label,
    name: item.name,
    sub: item.sub || text.label,
    desc: item.desc,
    tags: item.tags,
    url: item.url,
    preview: item.preview,
    cta: item.url ? text.cta : 'Soon',
    hint: item.url ? text.hint : 'Link coming soon',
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
    cta: text.cta,
    hint: text.hint,
  };
};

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
  };
};

type View = { tab: Tab; page: number; socialPage: number; open: string | null };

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

/** A standalone pager, for lists outside the tabs (Holo's card back). */
export const usePager = <T>(
  list: readonly T[],
  size: number,
  noun: Noun
): Pager<T> => {
  const [page, setPage] = useState(0);
  return makePager(list, size, page, noun, setPage);
};

export const COMMUNITY_NOUN = NOUNS.links;

export const useCard = (
  profile: Profile,
  options: CardOptions = {}
): CardState => {
  const {
    pageSize = 3,
    linkPageSize = 2,
    socialPageSize = 5,
    linksTab = true,
  } = options;
  const [view, setView] = useState<View>({
    tab: 'apps',
    page: 0,
    socialPage: 0,
    open: null,
  });
  const song = useSong(profile.song);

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
      links: profile.communities.map(communityEntry),
    }),
    [profile.items, profile.communities]
  );
  const socials = useMemo(
    () => profile.socials.map(socialEntry),
    [profile.socials]
  );

  // Only kinds with something in them get a tab.
  const tabIds: Tab[] = LIST_TABS.filter((id) => entries[id].length > 0);
  if (linksTab && (entries.links.length > 0 || socials.length > 0))
    tabIds.push('links');
  if (tabIds.length === 0) tabIds.push('apps');
  const tab = tabIds.includes(view.tab) ? view.tab : (tabIds[0] ?? 'apps');

  const list = entries[tab];
  const rows = makePager(
    list,
    tab === 'links' ? linkPageSize : pageSize,
    view.page,
    NOUNS[tab],
    (page) => setView((current) => ({ ...current, page }))
  );

  const socialPages = pageCount(socials.length, socialPageSize);
  const socialPage = clampPage(view.socialPage, socials.length, socialPageSize);
  const socialsLeft = socials.length - (socialPage + 1) * socialPageSize;

  const all = [
    ...entries.apps,
    ...entries.games,
    ...entries.tools,
    ...entries.links,
  ];
  const detail = all.find((entry) => entry.id === view.open) ?? null;

  return {
    tabs: tabIds.map((id) => ({
      id,
      label: TAB_LABELS[id],
      active: id === tab,
      select: () =>
        setView((current) => ({ ...current, tab: id, page: 0, open: null })),
    })),
    tab,
    isLinks: tab === 'links',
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
    communities: entries.links,
    detail,
    openEntry: (entry) =>
      setView((current) => ({ ...current, open: entry.id })),
    back: () => setView((current) => ({ ...current, open: null })),
    activate: (entry) => openUrl(entry.url),
    song,
    effects: profile.effects,
  };
};

export type FactKind = 'pronouns' | 'age' | 'gender';

/** One of the owner's optional details, shown as a badge. */
export type Fact = {
  kind: FactKind;
  /** "Pronouns", "Age" or "Gender". */
  title: string;
  /** The bare value, like "24". */
  value: string;
  /** What the badge shows, like "24 y/o". */
  label: string;
};

/** Pronouns, age and gender, in that order, skipping the empty ones. */
export const profileFacts = (profile: Profile): Fact[] => {
  const facts: Fact[] = [];
  if (profile.pronouns) {
    facts.push({
      kind: 'pronouns',
      title: 'Pronouns',
      value: profile.pronouns,
      label: profile.pronouns,
    });
  }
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

/** "u/name · status", skipping whichever part is empty. */
export const handleLine = (profile: Profile): string =>
  [profile.username ? `u/${profile.username}` : '', profile.status]
    .filter(Boolean)
    .join(' · ');
