import { reddit, redis } from '@devvit/web/server';
import {
  applyCommunityLookups,
  communitiesToLookUp,
  parseProfile,
  sampleProfile,
  type CommunityLookup,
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

/**
 * Reddit's spelling of a subreddit's name and its icon. A subreddit that
 * can't be looked up (private, banned, misspelt) keeps the name as typed and
 * gets no icon, so the card shows the theme's own icon instead.
 */
export const lookUpCommunity = async (
  name: string
): Promise<CommunityLookup> => {
  try {
    const info = await reddit.getSubredditInfoByName(name);
    if (!info.id) return { name, icon: '' };
    const styles = await reddit.getSubredditStyles(info.id);
    return { name: info.name ?? name, icon: styles.icon ?? '' };
  } catch (error) {
    console.error(`Could not look up r/${name}: ${String(error)}`);
    return { name, icon: '' };
  }
};

/** Looks up the icon of every community that doesn't have one yet. */
export const withCommunityIcons = async (
  profile: Profile
): Promise<Profile> => {
  const pending = communitiesToLookUp(profile);
  if (pending.length === 0) return profile;
  const found = await Promise.all(
    pending.map(
      async (community) =>
        [community.id, await lookUpCommunity(community.name)] as const
    )
  );
  return applyCommunityLookups(profile, new Map(found));
};

/**
 * Cards made before icons existed: looks their communities up once and
 * saves the icons. It re-reads the card just before saving and only fills in
 * icons, so an edit the owner made in the meantime isn't lost.
 */
export const fillMissingIcons = async (
  postId: string,
  profile: Profile
): Promise<Profile> => {
  if (communitiesToLookUp(profile).length === 0) return profile;
  const looked = await withCommunityIcons(profile);
  const found = new Map(
    looked.communities.map((community) => [
      community.id,
      { name: community.name, icon: community.icon ?? '' },
    ])
  );
  const latest = (await loadCard(postId)).profile;
  const merged = applyCommunityLookups(latest, found);
  await saveProfile(postId, merged);
  return merged;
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
