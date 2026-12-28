import type { UiResponse } from '@devvit/web/shared';
import { LIMITS, labelled } from '../../shared/profile';

/** Must match the `forms` key in devvit.json. */
export const CREATE_FORM = 'createCard';

const TITLE_LABEL = 'Title for your profile card';

/** Shown instead of the form when the user's card in this subreddit still shows. */
export const CARD_EXISTS: UiResponse = {
  showToast:
    'Your profile card already exists. Please delete it, then create another one.',
};

/**
 * Asks for the new card's post title. Shown again when the title can't be
 * used, with what was typed and the problem at the top and under the box.
 */
export const askForTitle = (problem = '', title = ''): UiResponse => ({
  showForm: {
    name: CREATE_FORM,
    form: {
      title: 'Create your profile card',
      description: problem
        ? `Fix this to create your card. ${labelled(TITLE_LABEL, problem)}`
        : 'Your card is posted from your account, with this as its title.',
      fields: [
        {
          type: 'string',
          name: 'title',
          label: TITLE_LABEL,
          required: true,
          defaultValue: title,
          placeholder: 'Like “Welcome to my profile!”',
          helpText: problem
            ? `⚠ ${problem}`
            : `Up to ${LIMITS.postTitle} characters.`,
        },
      ],
      acceptLabel: 'Create',
    },
  },
});
