import type { SocialKind } from '../../shared/profile';
import type { EntryKind, FactKind } from './useCard';

// 24×24 stroke icons shared by every theme.
export const PATHS = {
  card: 'M3 5h18v14H3zM7 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 10h4M14 14h4',
  app: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  game: 'M7 7h10a5 5 0 0 1 0 11H7A5 5 0 0 1 7 7zM7 10.5v4M5 12.5h4M16 11.5h.01M18 13.5h.01',
  tool: 'M14.5 3.5a5 5 0 0 0-5.8 6.6L3 15.8 5.2 18l5.7-5.7a5 5 0 0 0 6.6-5.8l-3 3-2.4-.6-.6-2.4z',
  sub: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M9 16v-5a2 2 0 0 1 2-2h1M14 16l3-7',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
  x: 'M5 5l14 14M19 5L5 19',
  yt: 'M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z',
  dc: 'M4 5h16v11H9l-5 4z',
  ig: 'M4 4h16v16H4zM12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M17 7h.01',
  tw: 'M4 3h16v11l-5 5h-4l-3 3v-3H4zM10 8v4M15 8v4',
  tt: 'M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.6 2.6 2.4 4.4 5 4.8',
  li: 'M4 4h16v16H4zM8 11v5M8 8v.01M12 16v-5M12 13a2 2 0 0 1 4 0v3',
  bs: 'M12 11.5C10 7.5 6.6 5 4.4 5c-.9 0-1.4.7-1.4 1.8 0 1.6.9 4.6 3.6 5.1-2.4.6-2.7 2.5-1.4 3.8 1.9 1.9 4.4.4 6.8-3.4 2.4 3.8 4.9 5.3 6.8 3.4 1.3-1.3 1-3.2-1.4-3.8 2.7-.5 3.6-3.5 3.6-5.1 0-1.1-.5-1.8-1.4-1.8-2.2 0-5.6 2.5-7.6 6.5z',
  web: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0M20 16a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10',
  muted: 'M3 9h4l5-4v14l-5-4H3zM16 9.5l5 5M21 9.5l-5 5',
  /** Two arrows turning round: the flip button. */
  flip: 'M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4',
} satisfies Record<string, string>;

// Filled shapes for particles and stickers.
export const SHAPES = {
  sparkle: 'M12 0L14.6 9.4 24 12 14.6 14.6 12 24 9.4 14.6 0 12 9.4 9.4Z',
  heart:
    'M12 21s-8-5.2-8-11.2A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8 3.2C20 15.8 12 21 12 21z',
  dot: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16',
  play: 'M8 5v14l11-7z',
  pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
} satisfies Record<string, string>;

export const ENTRY_ICON: Record<EntryKind, string> = {
  app: PATHS.app,
  game: PATHS.game,
  tool: PATHS.tool,
  community: PATHS.sub,
};

export const SOCIAL_ICON: Record<SocialKind, string> = {
  github: PATHS.code,
  x: PATHS.x,
  youtube: PATHS.yt,
  discord: PATHS.dc,
  instagram: PATHS.ig,
  twitch: PATHS.tw,
  tiktok: PATHS.tt,
  linkedin: PATHS.li,
  bluesky: PATHS.bs,
  website: PATHS.web,
};

/** Badge icons: a speech bubble, a birthday cake and a person. */
export const FACT_ICON: Record<FactKind, string> = {
  pronouns: 'M4 5h16v11H10l-5 4v-4H4zM8 10h8M8 13h5',
  age: 'M12 3v4M6 11h12a2 2 0 0 1 2 2v7H4v-7a2 2 0 0 1 2-2zM4 16c2.7 1.3 5.3-1.3 8 0s5.3 1.3 8 0',
  gender:
    'M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21c1-4.3 4-6.5 8-6.5s7 2.2 8 6.5',
};
