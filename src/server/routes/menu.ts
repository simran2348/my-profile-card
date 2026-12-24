import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { askForTitle } from '../core/createForm';

export const menu = new Hono();

/** "Create a profile card": asks for the title first; see forms.ts. */
menu.post('/post-create', (c) => {
  if (!context.userId) {
    return c.json<UiResponse>(
      { showToast: 'Log in to create a profile card.' },
      400
    );
  }
  return c.json<UiResponse>(askForTitle());
});
