import { reddit } from '@devvit/web/server';
import { sampleProfile, type Profile } from '../../shared/profile';
import { redditAvatar, startCard } from './card';

export type Owner = { id: string; name: string };

/** The card's words, for Reddit's checks on content posted as a user. */
const cardText = (profile: Profile): string =>
  [profile.displayName, profile.status, profile.bio].filter(Boolean).join('\n');

/**
 * Posts a new card from the owner's own account. Reddit needs a title on
 * every post, so it is just the owner's username.
 */
export const createPost = async (owner: Owner) => {
  const profile = sampleProfile(owner.name, await redditAvatar(owner.name));
  const post = await reddit.submitCustomPost({
    title: `u/${owner.name}`,
    runAs: 'USER',
    userGeneratedContent: { text: cardText(profile) },
    textFallback: {
      text: `u/${owner.name}’s profile card. Open this post on new Reddit or in the Reddit app to see it.`,
    },
  });
  await startCard(post.id, owner, profile);
  return post;
};
