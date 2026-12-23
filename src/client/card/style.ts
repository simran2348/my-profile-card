import type { CSSProperties } from 'react';
import type { SongState } from './useSong';

/** Song progress: real progress when there is audio, a looping fill otherwise. */
export const progressStyle = (song: SongState): CSSProperties =>
  song.progress === null
    ? { animationPlayState: song.run }
    : { width: `${Math.round(song.progress * 1000) / 10}%`, animation: 'none' };

export const progressClass = (song: SongState, base: string): string =>
  song.progress === null ? `${base} prog-sim` : base;

/** A stable pick from a palette for an id, so colours survive paging. */
export const pickFor = (id: string, palette: readonly string[]): string => {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length] ?? palette[0] ?? '#ffffff';
};
