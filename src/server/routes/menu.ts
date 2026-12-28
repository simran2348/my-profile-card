import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { existingCard } from '../core/card';
import { askForTitle, CARD_EXISTS } from '../core/createForm';

export const menu = new Hono();

/**
 * "Create a profile card": asks for the title first; see forms.ts. Each user
 * may have one card here, so someone whose card still shows is told so.
 */
menu.post('/post-create', async (c) => {
  if (!context.userId) {
    return c.json<UiResponse>(
      { showToast: 'Log in to create a profile card.' },
      400
    );
  }
  if (await existingCard(context.userId)) {
    return c.json<UiResponse>(CARD_EXISTS);
  }
  return c.json<UiResponse>(askForTitle());
});
