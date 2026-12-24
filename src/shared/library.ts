import type { ThemeId } from './profile.ts';

// Songs that ship with the app. Reddit only lets a post load files from the
// app itself or from Reddit, so songs can't come from other websites: they
// live in the project's public/audio folder and are listed here.
// The editor offers only what is listed, and the server accepts nothing else.

/** A song bundled in public/audio. */
export type LibrarySong = {
  id: string;
  title: string;
  /** Shown on the song bar. Includes any credit the licence asks for. */
  artist: string;
  /** File name in public/audio. */
  file: string;
  /** The theme it was picked for; the first song for a theme is suggested. */
  theme: ThemeId;
  /** 'Not recorded' means the source still needs looking up before publishing. */
  license: 'CC0' | 'CC-BY 3.0' | 'Not recorded';
  /** Where it was downloaded from. */
  source: string;
};

export const SONGS: LibrarySong[] = [
  {
    id: 'menu-music',
    title: 'Menu Music',
    artist: 'wipics',
    file: 'nitro-menu-music.m4a',
    theme: 'nitro',
    license: 'CC0',
    source: 'https://opengameart.org/content/menu-music-1',
  },
  {
    id: 'happy-adventure',
    title: 'Happy Adventure',
    artist: 'TinyWorlds',
    file: 'arcade-happy-adventure.mp3',
    theme: 'arcade',
    license: 'CC0',
    source: 'https://opengameart.org/content/happy-adventure-loop',
  },
  {
    id: 'jump',
    title: 'Jump',
    artist: 'ThePixel',
    file: 'arcade-jump.m4a',
    theme: 'arcade',
    license: 'CC0',
    source: 'https://opengameart.org/content/jump',
  },
  {
    // CC-BY 3.0: credit Eric Matyas with soundimage.org. The song bar shows
    // his name; the README's song credits carry the full credit.
    id: 'the-magic-box',
    title: 'The Magic Box',
    artist: 'Eric Matyas',
    file: 'holo-the-magic-box.m4a',
    theme: 'holo',
    license: 'CC-BY 3.0',
    source: 'https://opengameart.org/content/the-magic-box-looping',
  },
  {
    id: 'neo-synthwave',
    title: 'Neo Synthwave',
    artist: 'Radun',
    file: 'synthwave-neo-synthwave.m4a',
    theme: 'synthwave',
    license: 'Not recorded',
    source: '',
  },
  {
    id: 'corrupt-data-stream',
    title: 'Corrupt Data Stream',
    artist: 'Tsorthan Grove',
    file: 'terminal-corrupt-data-stream.m4a',
    theme: 'terminal',
    license: 'CC0',
    source: 'https://opengameart.org/content/corrupt-data-stream',
  },
  {
    id: 'cozy-puzzle',
    title: 'Cozy Puzzle',
    artist: 'MintoDog',
    file: 'scrapbook-cozy-puzzle.m4a',
    theme: 'scrapbook',
    license: 'CC0',
    source: 'https://opengameart.org/content/cozy-puzzle-in-game-3',
  },
  {
    id: 'chill-lofi',
    title: 'Chill Lofi Inspired',
    artist: 'omfgdude',
    file: 'vinyl-chill-lofi.m4a',
    theme: 'vinyl',
    license: 'CC0',
    source: 'https://opengameart.org/content/chill-lofi-inspired-loop-edit',
  },
  {
    id: 'midnight-cruiser',
    title: 'Midnight Cruiser',
    artist: 'Zane Little Music',
    file: 'vinyl-midnight-cruiser.m4a',
    theme: 'vinyl',
    license: 'CC0',
    source: 'https://opengameart.org/content/midnight-cruiser',
  },
];

export const songById = (id: string): LibrarySong | null =>
  SONGS.find((song) => song.id === id) ?? null;

export const songByFile = (file: string): LibrarySong | null =>
  SONGS.find((song) => song.file === file) ?? null;

/** The song suggested for a theme, if one was picked for it. */
export const themeSong = (theme: ThemeId): LibrarySong | null =>
  SONGS.find((song) => song.theme === theme) ?? null;
