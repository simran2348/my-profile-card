import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import { applyDraft, parseDraft } from '../../shared/draft';
import {
  EditError,
  cleanSubreddit,
  showsRedditStats,
  type ProfileResponse,
} from '../../shared/profile';
import {
  fillMissingIcons,
  loadCard,
  lookUpCommunity,
  newId,
  recordOlderCard,
  redditAvatar,
  redditStats,
  refreshPictures,
  saveProfile,
  withCommunityIcons,
  type Card,
} from '../core/card';
import { logSave } from '../core/log';

type ErrorResponse = { error: string };

type SubredditResponse = { name: string; icon: string };
type AvatarResponse = { avatar: string };

export const api = new Hono();

api.get('/profile', async (c) => {
  const { postId, userId } = context;
  if (!postId)
    return c.json<ErrorResponse>({ error: 'This card has no post.' }, 400);
  const card = await loadCard(postId);
  let profile = card.profile;
  try {
    profile = await fillMissingIcons(postId, profile);
  } catch (error) {
    // The card still shows, with the theme's own community icons.
    console.error(
      `Could not fill community icons on ${postId}: ${String(error)}`
    );
  }
  try {
    profile = await refreshPictures(postId, profile);
  } catch (error) {
    // The card still shows, with the pictures it has saved.
    console.error(`Could not refresh pictures on ${postId}: ${String(error)}`);
  }
  const isOwner = Boolean(userId) && userId === card.ownerId;
  if (isOwner && userId) {
    await recordOlderCard(userId, postId).catch((error: unknown) => {
      console.error(`Could not record card ${postId}: ${String(error)}`);
    });
  }
  // Visitors only need the stats when the card shows them; the owner gets
  // them anyway, for the editor's preview.
  const stats =
    isOwner || showsRedditStats(profile)
      ? await redditStats(profile.username)
      : null;
  return c.json<ProfileResponse>({ profile, isOwner, stats });
});

/** The card for an owner-only request, or why it can't be had. */
const ownCard = async (): Promise<
  { card: Card; postId: string } | { error: string; status: 400 | 403 }
> => {
  const { postId, userId } = context;
  if (!postId) return { error: 'This card has no post.', status: 400 };
  const card = await loadCard(postId);
  if (!userId || userId !== card.ownerId) {
    return { error: 'Only the card’s owner can edit it.', status: 403 };
  }
  return { card, postId };
};

/** Saves everything the editor sends, checked with the editor's own rules. */
api.post('/save', async (c) => {
  const owned = await ownCard();
  if ('error' in owned)
    return c.json<ErrorResponse>({ error: owned.error }, owned.status);
  const { card, postId } = owned;

  let body: unknown = null;
  try {
    body = await c.req.json();
  } catch {
    // Falls through to the "couldn't read" answer below.
  }
  const draft = parseDraft(body);
  if (!draft)
    return c.json<ErrorResponse>(
      { error: 'Those changes couldn’t be read. Reload and try again.' },
      400
    );

  try {
    // An empty avatar means "use my Reddit avatar".
    const avatar = draft.avatar || (await redditAvatar(card.profile.username));
    let profile = applyDraft(card.profile, { ...draft, avatar }, newId);
    // A community just added gets its icon from Reddit before it's saved.
    profile = await withCommunityIcons(profile);
    // Everything the card shows must be reportable, so a save that can't be
    // added to the post's edit log isn't saved.
    try {
      await logSave(postId, card.profile, profile);
    } catch (error) {
      console.error(`Edit log failed on ${postId}: ${String(error)}`);
      return c.json<ErrorResponse>(
        {
          error:
            'Your changes couldn’t be added to the post’s edit log, so they weren’t saved. Try again in a moment.',
        },
        503
      );
    }
    await saveProfile(postId, profile);
    return c.json<ProfileResponse>({
      profile,
      isOwner: true,
      stats: await redditStats(profile.username),
    });
  } catch (error) {
    if (error instanceof EditError)
      return c.json<ErrorResponse>({ error: error.message }, 400);
    console.error(`Save failed on ${postId}: ${String(error)}`);
    return c.json<ErrorResponse>(
      { error: 'Something went wrong. Try again.' },
      500
    );
  }
});

/** A subreddit's name as Reddit spells it, and its icon, for the editor. */
api.get('/subreddit', async (c) => {
  const owned = await ownCard();
  if ('error' in owned)
    return c.json<ErrorResponse>({ error: owned.error }, owned.status);
  const name = cleanSubreddit(c.req.query('name'));
  if (!name)
    return c.json<ErrorResponse>({ error: 'That isn’t a subreddit.' }, 400);
  return c.json<SubredditResponse>(await lookUpCommunity(name));
});

/** The owner's Reddit avatar, for the editor's "use my Reddit avatar". */
api.get('/reddit-avatar', async (c) => {
  const owned = await ownCard();
  if ('error' in owned)
    return c.json<ErrorResponse>({ error: owned.error }, owned.status);
  return c.json<AvatarResponse>({
    avatar: await redditAvatar(owned.card.profile.username),
  });
});
