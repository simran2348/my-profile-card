import type { UiResponse } from '@devvit/web/shared';
import { LIMITS } from '../../shared/profile';

/** Must match the `forms` key in devvit.json. */
export const CREATE_FORM = 'createCard';

/**
 * Asks for the new card's post title. Shown again, with the reason and what
 * was typed, when the title can't be used.
 */
export const askForTitle = (problem = '', title = ''): UiResponse => ({
  showForm: {
    name: CREATE_FORM,
    form: {
      title: 'Create your profile card',
      description:
        problem ||
        'Your card is posted from your account, with this as its title.',
      fields: [
        {
          type: 'string',
          name: 'title',
          label: 'Title for your profile card',
          required: true,
          defaultValue: title,
          placeholder: 'Like “Meet the dev behind my games”',
          helpText: `Up to ${LIMITS.postTitle} characters.`,
        },
      ],
      acceptLabel: 'Create',
    },
  },
});
