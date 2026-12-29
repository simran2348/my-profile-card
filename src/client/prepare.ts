import type { ComponentType } from 'react';
import { showsGallery, type Profile, type ThemeId } from '../shared/profile';
import type { ThemeProps } from './themes/types';

export type Theme = ComponentType<ThemeProps>;

// Each theme is its own chunk, with its own styles and fonts, so the feed
// only downloads the one it shows.
const THEMES: Record<ThemeId, () => Promise<Theme>> = {
  nitro: () => import('./themes/nitro/Nitro').then((m) => m.Nitro),
  arcade: () => import('./themes/arcade/Arcade').then((m) => m.Arcade),
  holo: () => import('./themes/holo/Holo').then((m) => m.Holo),
  synthwave: () =>
    import('./themes/synthwave/Synthwave').then((m) => m.Synthwave),
  terminal: () => import('./themes/terminal/Terminal').then((m) => m.Terminal),
  scrapbook: () =>
    import('./themes/scrapbook/Scrapbook').then((m) => m.Scrapbook),
  vinyl: () => import('./themes/vinyl/Vinyl').then((m) => m.Vinyl),
  sakura: () => import('./themes/sakura/Sakura').then((m) => m.Sakura),
};

/** The longest the card waits for fonts and pictures, so a slow one never keeps it hidden. */
const ASSET_WAIT_MS = 6000;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Downloads and unpacks a picture, so it appears whole. A broken one counts as done. */
const loadImage = (src: string): Promise<void> => {
  const image = new Image();
  image.src = src;
  return image.decode().catch(() => undefined);
};

/**
 * Downloads every font the page declares but hasn't used yet. Fonts only
 * download once text needs them, so without this the card would first show
 * in a stand-in font. Only the theme's own fonts are declared, once its
 * styles are in.
 */
const loadFonts = async (): Promise<void> => {
  const loading: Promise<unknown>[] = [];
  document.fonts.forEach((face) => {
    if (face.status === 'unloaded') {
      loading.push(face.load().catch(() => undefined));
    }
  });
  await Promise.all(loading);
};

/**
 * A theme's code, styles and fonts, for the editor's preview. Pictures
 * aren't waited for: the preview shows them as they arrive.
 */
export const loadTheme = async (id: ThemeId): Promise<Theme> => {
  const theme = await THEMES[id]();
  await Promise.race([loadFonts(), wait(ASSET_WAIT_MS)]);
  return theme;
};

/**
 * The pictures on the front of the card, including the gallery's first
 * photo. The other photos and the apps face's previews load meanwhile.
 */
const frontImages = (profile: Profile): string[] =>
  [
    profile.avatar,
    profile.banner?.src ?? '',
    showsGallery(profile) ? (profile.photos[0] ?? '') : '',
    ...profile.communities.map((community) => community.icon ?? ''),
  ].filter((src) => src !== '');

/**
 * Loads everything the card's first look needs, so it appears complete:
 * the theme's code and styles, its fonts, and the pictures on the front.
 * Fonts and pictures get ASSET_WAIT_MS at most. The song isn't included:
 * it can take seconds, and it loads when it's played.
 */
export const prepareCard = async (profile: Profile): Promise<Theme> => {
  const pictures = Promise.all(frontImages(profile).map(loadImage));
  const theme = await THEMES[profile.theme]().catch((error: unknown) => {
    console.error(error);
    throw new Error(
      'The card couldn’t load. Check your connection and open the post again.'
    );
  });
  await Promise.race([
    Promise.all([pictures, loadFonts()]),
    wait(ASSET_WAIT_MS),
  ]);
  return theme;
};
