import { navigateTo, showToast } from '@devvit/web/client';

export const openUrl = (url: string): void => {
  if (url) navigateTo(url);
};

/** For socials without a public page (a Discord username): copy the name. */
export const copyHandle = (label: string, handle: string): void => {
  const fallback = () => showToast(`${label}: ${handle}`);
  if (!navigator.clipboard) {
    fallback();
    return;
  }
  navigator.clipboard
    .writeText(handle)
    .then(() =>
      showToast({
        text: `Copied ${label} name: ${handle}`,
        appearance: 'success',
      })
    )
    .catch(fallback);
};
