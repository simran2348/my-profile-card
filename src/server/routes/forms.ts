import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { cleanPostTitle, LIMITS } from '../../shared/profile';
import { existingCard } from '../core/card';
import { askForTitle, CARD_EXISTS } from '../core/createForm';
import { createPost } from '../core/post';

export const forms = new Hono();

/** The "Create your profile card" form: checks the title, then posts. */
forms.post('/create-card', async (c) => {
  const body: unknown = await c.req.json().catch(() => null);
  const raw =
    typeof body === 'object' && body !== null && 'title' in body
      ? body.title
      : '';
  const title = cleanPostTitle(raw);
  // Reddit's form marks the field required, but check here too.
  if (!title) {
    return c.json<UiResponse>(askForTitle('Can’t be empty.'));
  }
  // Counted in UTF-16 units, where an emoji is 2: the stricter way to count.
  if (title.length > LIMITS.postTitle) {
    return c.json<UiResponse>(
      askForTitle(
        `It’s ${title.length} characters; the limit is ${LIMITS.postTitle}.`,
        title
      )
    );
  }

  const name = await reddit.getCurrentUsername();
  if (!context.userId || !name) {
    return c.json<UiResponse>(
      { showToast: 'Log in to create a profile card.' },
      400
    );
  }
  // Checked again here: a card may have been made since the form opened.
  if (await existingCard(context.userId)) {
    return c.json<UiResponse>(CARD_EXISTS);
  }
  try {
    const post = await createPost({ id: context.userId, name }, title);
    return c.json<UiResponse>({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      showToast: {
        text: 'Card posted. Tap Edit on it to make it yours.',
        appearance: 'success',
      },
    });
  } catch (error) {
    console.error(`Error creating post: ${String(error)}`);
    return c.json<UiResponse>(
      { showToast: 'Failed to create the profile card' },
      400
    );
  }
});
