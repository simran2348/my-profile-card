import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  const name = await reddit.getCurrentUsername();
  if (!context.userId || !name) {
    return c.json<UiResponse>(
      { showToast: 'Log in to create a profile card.' },
      400
    );
  }
  try {
    const post = await createPost({ id: context.userId, name });
    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
        showToast: {
          text: 'Card posted. Tap Edit on it to make it yours.',
          appearance: 'success',
        },
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${String(error)}`);
    return c.json<UiResponse>(
      { showToast: 'Failed to create the profile card' },
      400
    );
  }
});
