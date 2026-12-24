import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import {
  EditError,
  applyEdit,
  parseEdit,
  type Profile,
  type ProfileResponse,
} from '../../shared/profile';
import {
  fillMissingIcons,
  loadCard,
  newId,
  redditAvatar,
  saveProfile,
  withCommunityIcons,
} from '../core/card';

type ErrorResponse = { error: string };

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
  return c.json<ProfileResponse>({
    profile,
    isOwner: Boolean(userId) && userId === card.ownerId,
  });
});

api.post('/edit', async (c) => {
  const { postId, userId } = context;
  if (!postId)
    return c.json<ErrorResponse>({ error: 'This card has no post.' }, 400);
  const card = await loadCard(postId);
  if (!userId || userId !== card.ownerId) {
    return c.json<ErrorResponse>(
      { error: 'Only the card’s owner can edit it.' },
      403
    );
  }

  let body: unknown = null;
  try {
    body = await c.req.json();
  } catch {
    // Falls through to the "not a known edit" answer below.
  }
  const edit = parseEdit(body);
  if (!edit)
    return c.json<ErrorResponse>(
      { error: 'That change isn’t supported.' },
      400
    );

  try {
    let profile: Profile;
    if (edit.op === 'avatar' && !edit.avatar) {
      // An empty upload means "go back to my Reddit avatar".
      profile = {
        ...card.profile,
        avatar: await redditAvatar(card.profile.username),
      };
    } else {
      profile = applyEdit(card.profile, edit, newId);
    }
    // A community just added gets its icon from Reddit before it's saved.
    profile = await withCommunityIcons(profile);
    await saveProfile(postId, profile);
    return c.json<ProfileResponse>({ profile, isOwner: true });
  } catch (error) {
    if (error instanceof EditError)
      return c.json<ErrorResponse>({ error: error.message }, 400);
    console.error(`Edit failed on ${postId}: ${String(error)}`);
    return c.json<ErrorResponse>(
      { error: 'Something went wrong. Try again.' },
      500
    );
  }
});
