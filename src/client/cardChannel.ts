import { context } from '@devvit/web/client';
import { parseProfile, isRecord, type Profile } from '../shared/profile';

// The editor opens in its own frame, next to the post's card. After a save
// it tells the card straight away, so the card doesn't wait to be focused.
// Every card post of the app shares this channel, so messages carry the
// post they're for.

const CHANNEL = 'profile-card:saved';

/** Tells this post's card that a new version was saved. */
export const announceSaved = (profile: Profile): void => {
  if (typeof BroadcastChannel !== 'function') return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage({ postId: context.postId, profile });
  channel.close();
};

/** Calls `onSaved` whenever this post's card is saved elsewhere. Returns a stop function. */
export const listenForSaves = (
  onSaved: (profile: Profile) => void
): (() => void) => {
  if (typeof BroadcastChannel !== 'function') return () => undefined;
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (event: MessageEvent<unknown>) => {
    const data = event.data;
    if (!isRecord(data) || data.postId !== context.postId) return;
    onSaved(parseProfile(data.profile));
  };
  return () => channel.close();
};
