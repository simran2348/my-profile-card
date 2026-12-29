import {
  SOCIAL_LABELS,
  isRedditAvatar,
  ratingText,
  usesRedditAvatar,
  type Community,
  type DmMode,
  type Item,
  type ItemKind,
  type PlayedGame,
  type Profile,
  type Social,
} from './profile.ts';

// The card's edit log: every save that changes what people can read or see
// on the card is posted as a reply under one pinned comment, so it can be
// reported like any other comment. This file works out what to post; the
// server builds the comments from it.

/** A picture or GIF the log shows. */
export type LogPicture = { url: string; gif: boolean };

/** One change: a bold label, then what it is now. */
export type LogLine = {
  label: string;
  text: string;
  /** A web address after the text, as a link. Empty: none. */
  url: string;
  /** Longer words, shown as a quote under the line. Empty: none. */
  quote: string;
  picture: LogPicture | null;
  /** A detail of the line above it, like an app's link under its name. */
  sub: boolean;
};

export type LogSection = { title: string; lines: LogLine[] };

const line = (
  label: string,
  parts: Partial<Omit<LogLine, 'label'>> = {}
): LogLine => ({
  label,
  text: parts.text ?? '',
  url: parts.url ?? '',
  quote: parts.quote ?? '',
  picture: parts.picture ?? null,
  sub: parts.sub ?? false,
});

/** Uploaded GIFs keep their .gif ending; everything else is a still picture. */
export const isGif = (url: string): boolean => {
  try {
    return /\.gif$/i.test(new URL(url).pathname);
  } catch {
    return false;
  }
};

const picture = (url: string): LogPicture => ({ url, gif: isGif(url) });
const pictureWord = (url: string) => (isGif(url) ? 'new GIF' : 'new picture');

const REMOVED = 'removed';

/** A text field: its new value, or that it was cleared. */
const textChange = (label: string, before: string, after: string) =>
  before === after ? [] : [line(label, { text: after || REMOVED })];

const DM_WORDS: Record<DmMode, string> = {
  open: 'open',
  closed: 'closed',
  closedNote: 'closed, with a message',
};

const aboutYou = (before: Profile, after: Profile): LogLine[] => [
  ...textChange('Display name', before.displayName, after.displayName),
  ...textChange('Status', before.status, after.status),
  ...(before.bio === after.bio
    ? []
    : [
        after.bio
          ? line('About', { quote: after.bio })
          : line('About', { text: REMOVED }),
      ]),
  ...(before.age === after.age
    ? []
    : [
        line('Age', { text: after.age === null ? REMOVED : String(after.age) }),
      ]),
  ...textChange('Gender', before.gender, after.gender),
  ...textChange('Hobbies', before.hobbies.join(', '), after.hobbies.join(', ')),
];

const pictures = (before: Profile, after: Profile): LogLine[] => {
  const lines: LogLine[] = [];
  // Reddit avatars are fetched fresh, so one Snoo replacing another is
  // Reddit's change, not the owner's.
  const bothFromReddit =
    usesRedditAvatar(before.avatar) && usesRedditAvatar(after.avatar);
  if (before.avatar !== after.avatar && !bothFromReddit) {
    lines.push(
      !after.avatar || isRedditAvatar(after.avatar)
        ? line('Avatar', { text: 'their Reddit avatar' })
        : line('Avatar', {
            text: pictureWord(after.avatar),
            picture: picture(after.avatar),
          })
    );
  }
  const was = before.banner?.src ?? '';
  const now = after.banner?.src ?? '';
  if (was !== now) {
    lines.push(
      now
        ? line('Banner', { text: pictureWord(now), picture: picture(now) })
        : line('Banner', { text: REMOVED })
    );
  }
  return lines;
};

/**
 * The gallery: turned on or off, photos added (each linked) or removed, and
 * a new order. Photos are told apart by their address.
 */
const gallery = (before: Profile, after: Profile): LogLine[] => {
  const added = after.photos.filter((src) => !before.photos.includes(src));
  const removed = before.photos.filter((src) => !after.photos.includes(src));
  const kept = after.photos.filter((src) => before.photos.includes(src));
  const keptBefore = before.photos.filter((src) => after.photos.includes(src));
  return [
    ...(before.gallery === after.gallery
      ? []
      : [
          line('Gallery', {
            text: after.gallery
              ? 'on, in place of hobbies, links and song'
              : 'off',
          }),
        ]),
    ...added.map((src) =>
      line('Added photo', {
        text: pictureWord(src),
        picture: picture(src),
      })
    ),
    ...(removed.length === 0
      ? []
      : [
          line('Removed', {
            text: removed.length === 1 ? '1 photo' : `${removed.length} photos`,
          }),
        ]),
    ...(kept.join('\n') === keptBefore.join('\n')
      ? []
      : [line('Photo order', { text: 'changed' })]),
  ];
};

const dms = (before: Profile, after: Profile): LogLine[] => [
  ...(before.dm.mode === after.dm.mode
    ? []
    : [line('Setting', { text: DM_WORDS[after.dm.mode] })]),
  ...(before.dm.message === after.dm.message
    ? []
    : [
        after.dm.message
          ? line('DM message', { quote: after.dm.message })
          : line('DM message', {
              text: 'removed, so the card says the default',
            }),
      ]),
];

/** Pairs up a list's entries by id: added, kept (with both sides), removed. */
const pairUp = <T extends { id: string }>(before: T[], after: T[]) => {
  const old = new Map(before.map((entry) => [entry.id, entry]));
  const now = new Set(after.map((entry) => entry.id));
  return {
    added: after.filter((entry) => !old.has(entry.id)),
    kept: after.flatMap((entry) => {
      const was = old.get(entry.id);
      return was ? [{ was, now: entry }] : [];
    }),
    removed: before.filter((entry) => !now.has(entry.id)),
  };
};

const socialLine = (verb: string, social: Social) =>
  line(`${verb} ${SOCIAL_LABELS[social.kind]}`, {
    text: social.handle,
    url: social.url,
  });

const links = (before: Profile, after: Profile): LogLine[] => {
  const { added, kept, removed } = pairUp(before.socials, after.socials);
  return [
    ...added.map((social) => socialLine('Added', social)),
    ...kept
      .filter(
        ({ was, now }) =>
          was.kind !== now.kind ||
          was.handle !== now.handle ||
          was.url !== now.url
      )
      .map(({ now }) => socialLine('Changed', now)),
    ...removed.map((social) =>
      line(`Removed ${SOCIAL_LABELS[social.kind]}`, { text: social.handle })
    ),
  ];
};

const communityText = (community: Community) =>
  community.desc
    ? `r/${community.name} · ${community.desc}`
    : `r/${community.name}`;

const communities = (before: Profile, after: Profile): LogLine[] => {
  const { added, kept, removed } = pairUp(
    before.communities,
    after.communities
  );
  return [
    ...(before.showCommunities === after.showCommunities
      ? []
      : [
          line('On the card', {
            text: after.showCommunities ? 'shown' : 'hidden',
          }),
        ]),
    ...added.map((community) =>
      line('Added', { text: communityText(community) })
    ),
    // Only the owner's words count; Reddit's own icon lookups don't.
    ...kept
      .filter(({ was, now }) => was.name !== now.name || was.desc !== now.desc)
      .map(({ now }) => line('Changed', { text: communityText(now) })),
    ...removed.map((community) =>
      line('Removed', { text: `r/${community.name}` })
    ),
  ];
};

/** An item's details, each a line under its name. Only `fields` are shown. */
const itemDetails = (
  item: Item,
  fields: ReadonlySet<'url' | 'desc' | 'tags' | 'preview'>
): LogLine[] => {
  const lines: LogLine[] = [];
  if (fields.has('url'))
    lines.push(
      line(
        'Link',
        item.url ? { url: item.url, sub: true } : { text: REMOVED, sub: true }
      )
    );
  if (fields.has('desc'))
    lines.push(
      line(
        'Summary',
        item.desc
          ? { quote: item.desc, sub: true }
          : { text: REMOVED, sub: true }
      )
    );
  if (fields.has('tags'))
    lines.push(
      line('Tags', { text: item.tags.join(', ') || REMOVED, sub: true })
    );
  if (fields.has('preview'))
    lines.push(
      line(
        'Preview',
        item.preview
          ? {
              text: pictureWord(item.preview),
              picture: picture(item.preview),
              sub: true,
            }
          : { text: REMOVED, sub: true }
      )
    );
  return lines;
};

const KIND_WORDS: Record<ItemKind, string> = {
  app: 'app',
  game: 'game',
  tool: 'tool',
};

/** "New name (was Old name)", or just the name when it is the same. */
const renamed = (was: string, now: string) =>
  was === now ? now : `${now} (was ${was})`;

/** The Projects list: apps, games and tools, each with its type. */
const items = (before: Profile, after: Profile): LogLine[] => {
  const { added, kept, removed } = pairUp(before.items, after.items);
  const filled = (item: Item) =>
    new Set(
      (['url', 'desc', 'tags', 'preview'] as const).filter((field) =>
        field === 'tags' ? item.tags.length > 0 : item[field] !== ''
      )
    );
  const lines: LogLine[] = [];
  for (const item of added) {
    lines.push(
      line(`Added ${KIND_WORDS[item.kind]}`, { text: item.name }),
      ...itemDetails(item, filled(item))
    );
  }
  for (const { was, now } of kept) {
    const changed = new Set(
      (['url', 'desc', 'tags', 'preview'] as const).filter((field) =>
        field === 'tags'
          ? was.tags.join('\n') !== now.tags.join('\n')
          : was[field] !== now[field]
      )
    );
    if (was.name === now.name && was.kind === now.kind && changed.size === 0) {
      continue;
    }
    lines.push(
      line('Changed', { text: renamed(was.name, now.name) }),
      ...(was.kind === now.kind
        ? []
        : [
            line('Type', {
              text: `${KIND_WORDS[now.kind]} (was ${KIND_WORDS[was.kind]})`,
              sub: true,
            }),
          ]),
      ...itemDetails(now, changed)
    );
  }
  for (const item of removed) {
    lines.push(line(`Removed ${KIND_WORDS[item.kind]}`, { text: item.name }));
  }
  return lines;
};

const stars = (rating: number) => `${ratingText(rating)} / 5 stars`;

const coverLine = (game: PlayedGame) =>
  line(
    'Cover',
    game.cover
      ? {
          text: pictureWord(game.cover),
          picture: picture(game.cover),
          sub: true,
        }
      : { text: REMOVED, sub: true }
  );

/** Games played: added, renamed, rated again, a new cover, or removed. */
const played = (before: Profile, after: Profile): LogLine[] => {
  const { added, kept, removed } = pairUp(before.played, after.played);
  const lines: LogLine[] = [];
  for (const game of added) {
    lines.push(
      line('Added', { text: `${game.name}, ${stars(game.rating)}` }),
      ...(game.cover ? [coverLine(game)] : [])
    );
  }
  for (const { was, now } of kept) {
    const rated = was.rating !== now.rating;
    const covered = was.cover !== now.cover;
    if (was.name === now.name && !rated && !covered) continue;
    lines.push(
      line('Changed', { text: renamed(was.name, now.name) }),
      ...(rated
        ? [
            line('Rating', {
              text: `${stars(now.rating)} (was ${ratingText(was.rating)})`,
              sub: true,
            }),
          ]
        : []),
      ...(covered ? [coverLine(now)] : [])
    );
  }
  for (const game of removed) {
    lines.push(line('Removed', { text: game.name }));
  }
  return lines;
};

/**
 * What a save changed in the words, links and pictures people see on the
 * card, by section. Empty when nothing like that changed (a new theme, say).
 */
export const describeChanges = (
  before: Profile,
  after: Profile
): LogSection[] =>
  [
    { title: 'About you', lines: aboutYou(before, after) },
    { title: 'Pictures', lines: pictures(before, after) },
    { title: 'Gallery', lines: gallery(before, after) },
    { title: 'DMs', lines: dms(before, after) },
    { title: 'Links', lines: links(before, after) },
    { title: 'Communities I moderate', lines: communities(before, after) },
    { title: 'Projects', lines: items(before, after) },
    { title: 'Games played', lines: played(before, after) },
  ].filter((section) => section.lines.length > 0);

/** Roughly how much of a comment a line takes, in characters. */
const lineSize = (entry: LogLine) =>
  entry.label.length +
  entry.text.length +
  entry.url.length * 2 +
  entry.quote.length +
  (entry.picture ? entry.picture.url.length + 40 : 0) +
  12;

/**
 * Splits a log entry into comments that each stay well inside Reddit's
 * 10,000-character limit, at about `maxChars`. A section that doesn't fit
 * carries on in the next comment, never in the middle of an app's details.
 */
export const splitLog = (
  sections: LogSection[],
  maxChars = 7000
): LogSection[][] => {
  const parts: LogSection[][] = [];
  let part: LogSection[] = [];
  let size = 0;
  const close = () => {
    if (part.length > 0) parts.push(part);
    part = [];
    size = 0;
  };
  for (const section of sections) {
    // A line and the details under it (an app and its link, summary...)
    // always go in the same comment.
    const groups: LogLine[][] = [];
    for (const entry of section.lines) {
      const last = groups[groups.length - 1];
      if (entry.sub && last) last.push(entry);
      else groups.push([entry]);
    }
    let current: LogSection | null = null;
    for (const group of groups) {
      const groupSize = group.reduce((sum, entry) => sum + lineSize(entry), 0);
      const titleSize = current ? 0 : section.title.length + 12;
      if (size + titleSize + groupSize > maxChars && part.length > 0) {
        close();
        current = null;
      }
      if (!current) {
        const continued = parts.some((done) =>
          done.some((kept) => kept.title === section.title)
        );
        current = {
          title: continued ? `${section.title} (continued)` : section.title,
          lines: [],
        };
        part.push(current);
        size += section.title.length + 12;
      }
      current.lines.push(...group);
      size += groupSize;
    }
  }
  close();
  return parts;
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const two = (value: number) => String(value).padStart(2, '0');

/** "Sat, 27 Dec 2026 · 14:05 UTC": the same for everyone, wherever they are. */
export const logStamp = (date: Date): string =>
  `${DAYS[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()} · ${two(date.getUTCHours())}:${two(date.getUTCMinutes())} UTC`;
