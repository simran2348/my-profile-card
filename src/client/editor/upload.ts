import { showForm } from '@devvit/web/client';

// Reddit's upload function only takes a web address to fetch, so a picture
// picked on a phone can't go up from the editor itself. Pictures go through
// Reddit's own picture form instead, which uploads them and hands back where
// they're stored.

/** Upload guidance. Each size covers the crop of every theme. */
export const GUIDE = {
  avatar:
    'Square, at least 256 × 256 px (512 × 512 is ideal). PNG, JPG or GIF. Most themes cut it to a circle, so keep your face or logo in the centre.',
  banner:
    'Best size: 1500 × 500 px (3:1). PNG, JPG or GIF, ideally under 5 MB. Keep faces and text inside the middle 1200 × 240 px. Your name sits over the left side in most themes.',
  preview:
    'PNG, JPG or GIF; a GIF plays in the card. The whole picture always shows, with a blurred copy filling the space around it. About 2:1 fits best, like 1200 × 600 px.',
  cover:
    'Any shape works: the whole cover always shows, with a blurred copy filling the space around it. Landscape fits the card best, like a store banner (about 16:9, 1280 × 720 px). PNG, JPG or GIF.',
  photo:
    'Landscape fits best: about 3:2, like 1200 × 800 px. PNG, JPG or GIF (GIFs play), ideally under 5 MB each. The whole photo always shows, with a blurred copy of it filling any space around it.',
} as const;

/**
 * Opens Reddit's picture form. Resolves with the uploaded picture's address,
 * or null when it was closed without one.
 */
export const pickImage = async (
  title: string,
  helpText: string
): Promise<string | null> => {
  const result = await showForm({
    title,
    fields: [
      {
        type: 'image',
        name: 'image',
        label: 'Choose a picture or GIF',
        helpText,
        required: true,
      },
    ],
    acceptLabel: 'Use it',
  });
  if (result.action !== 'SUBMITTED') return null;
  const values: Record<string, unknown> = { ...result.values };
  return typeof values.image === 'string' && values.image ? values.image : null;
};
