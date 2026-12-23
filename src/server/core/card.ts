import { reddit, redis } from '@devvit/web/server';
import {
  parseProfile,
  sampleProfile,
  type Profile,
} from '../../shared/profile';

// Each card post stores its profile as JSON, plus the id of the user who
// created it, who is the only one who may edit it.
const profileKey = (postId: string) => `card:${postId}:profile`;
const ownerKey = (postId: string) => `card:${postId}:owner`;

export type Card = {
  ownerId: string | undefined;
  profile: Profile;
};

export const loadCard = async (postId: string): Promise<Card> => {
  const [raw, ownerId] = await Promise.all([
    redis.get(profileKey(postId)),
    redis.get(ownerKey(postId)),
  ]);
  let stored: unknown = null;
  if (raw) {
    try {
      stored = JSON.parse(raw);
    } catch (error) {
      console.error(`Card ${postId} has unreadable data: ${String(error)}`);
    }
  }
  return {
    ownerId: ownerId ?? undefined,
    profile: stored ? parseProfile(stored) : sampleProfile('', ''),
  };
};

export const saveProfile = async (
  postId: string,
  profile: Profile
): Promise<void> => {
  await redis.set(profileKey(postId), JSON.stringify(profile));
};

export const redditAvatar = async (username: string): Promise<string> => {
  if (!username) return '';
  try {
    return (await reddit.getSnoovatarUrl(username)) ?? '';
  } catch (error) {
    console.error(
      `Could not load the avatar for u/${username}: ${String(error)}`
    );
    return '';
  }
};

/** Stores a new post's first profile and the user who may edit it. */
export const startCard = async (
  postId: string,
  owner: { id: string },
  profile: Profile
): Promise<void> => {
  await Promise.all([
    saveProfile(postId, profile),
    redis.set(ownerKey(postId), owner.id),
  ]);
};

export const newId = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
