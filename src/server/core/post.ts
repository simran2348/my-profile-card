import { reddit } from '@devvit/web/server';
import { sampleProfile, type Profile } from '../../shared/profile';
import { redditAvatar, startCard } from './card';

export type Owner = { id: string; name: string };

/**
 * Reddit needs a title on every post and rejects an empty one. U+2800 (the
 * Braille blank) shows as an empty space but still counts as a character.
 */
const BLANK_TITLE = '\u2800';

/** The card's words, for Reddit's checks on content posted as a user. */
const cardText = (profile: Profile): string =>
  [profile.displayName, profile.status, profile.bio].filter(Boolean).join('\n');

const submit = (owner: Owner, profile: Profile, title: string) =>
  reddit.submitCustomPost({
    title,
    runAs: 'USER',
    userGeneratedContent: { text: cardText(profile) },
    textFallback: {
      text: `u/${owner.name}’s profile card. Open this post on new Reddit or in the Reddit app to see it.`,
    },
  });

/**
 * Posts a new card from the owner's own account, with a title that looks
 * blank. If Reddit turns the blank title down, it posts again with the
 * owner's username as the title.
 */
export const createPost = async (owner: Owner) => {
  const profile = sampleProfile(owner.name, await redditAvatar(owner.name));
  let post;
  try {
    post = await submit(owner, profile, BLANK_TITLE);
  } catch (error) {
    console.warn(
      `Blank title was refused, using the username: ${String(error)}`
    );
    post = await submit(owner, profile, `u/${owner.name}`);
  }
  await startCard(post.id, owner, profile);
  return post;
};
