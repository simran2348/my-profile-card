import { reddit } from '@devvit/web/server';
import { sampleProfile, type Profile } from '../../shared/profile';
import { redditAvatar, startCard, withCommunityIcons } from './card';
import { startLog } from './log';

export type Owner = { id: string; name: string };

/** The card's words, for Reddit's checks on content posted as a user. */
const cardText = (profile: Profile): string =>
  [profile.displayName, profile.status, profile.bio].filter(Boolean).join('\n');

/** Posts a new card from the owner's own account, with the title they chose. */
export const createPost = async (owner: Owner, title: string) => {
  const profile = await withCommunityIcons(
    sampleProfile(owner.name, await redditAvatar(owner.name))
  );
  const post = await reddit.submitCustomPost({
    title,
    runAs: 'USER',
    userGeneratedContent: { text: [title, cardText(profile)].join('\n') },
    textFallback: {
      text: `u/${owner.name}’s profile card. Open this post on new Reddit or in the Reddit app to see it.`,
    },
  });
  await startCard(post.id, owner, profile);
  await startLog(post.id, owner.name);
  return post;
};
