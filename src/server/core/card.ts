import { reddit, redis } from '@devvit/web/server';
import {
  applyCommunityLookups,
  applyFreshPictures,
  cleanText,
  cleanUrl,
  communitiesToLookUp,
  parseProfile,
  parseStats,
  REDDIT_BADGES,
  sampleProfile,
  type CommunityLookup,
  type Profile,
  type RedditBadge,
  type RedditStats,
  usesRedditAvatar,
} from '../../shared/profile';

// Each card post stores its profile as JSON, plus the id of the user who
// created it, who is the only one who may edit it.
const profileKey = (postId: string) => `card:${postId}:profile`;
const ownerKey = (postId: string) => `card:${postId}:owner`;
// The post holding each user's card in this subreddit: one card per user.
const userCardKey = (userId: string) => `user:${userId}:card`;
// Set while a card's Reddit avatar and community icons count as fresh.
const freshKey = (postId: string) => `card:${postId}:fresh`;

type PostId = `t3_${string}`;
const isPostId = (id: string): id is PostId => id.startsWith('t3_');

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

// `stats2:` since stats carry badges and trophy details, so the panel shows
// them at once rather than after the old cache runs out.
const statsKey = (username: string) => `stats2:${username.toLowerCase()}`;
/** Reddit stats change slowly, so each account's are asked for at most this often. */
const STATS_TTL_MS = 6 * 60 * 60 * 1000;
/** The most trophies kept: more than any theme shows. */
const MAX_TROPHIES = 30;

const fetchRedditStats = async (
  username: string
): Promise<RedditStats | null> => {
  const user = await reddit.getUserByUsername(username);
  if (!user) return null;
  const trophies = await user.getTrophies().catch((error: unknown) => {
    console.error(
      `Could not load trophies for u/${username}: ${String(error)}`
    );
    return [];
  });
  // Each flag is read on its own: one Reddit leaves out only loses its badge.
  const flags: Record<RedditBadge, () => boolean> = {
    admin: () => user.isAdmin,
    moderator: () => user.isModerator,
    premium: () => user.hasRedditPremium,
    verified: () => user.hasVerifiedEmail,
  };
  const badges = REDDIT_BADGES.filter((badge) => {
    try {
      return flags[badge]() === true;
    } catch {
      return false;
    }
  });
  return {
    joined: user.createdAt.toISOString(),
    postKarma: user.linkKarma,
    commentKarma: user.commentKarma,
    badges,
    trophies: [...trophies]
      .sort((a, b) => (b.grantedAt ?? 0) - (a.grantedAt ?? 0))
      .flatMap((trophy) => {
        const name = cleanText(trophy.name, 60);
        if (!name) return [];
        return [
          {
            name,
            icon: cleanUrl(trophy.iconUrl ?? trophy.iconSmallUrl),
            description: cleanText(trophy.description, 140),
            granted: grantedDate(trophy.grantedAt),
          },
        ];
      })
      .slice(0, MAX_TROPHIES),
  };
};

/**
 * A trophy's grant time as an ISO date. Reddit gives it in seconds; a value
 * in milliseconds is read as such. Null when it's missing or makes no sense.
 */
const grantedDate = (time: number | undefined): string | null => {
  if (typeof time !== 'number' || !Number.isFinite(time) || time <= 0) {
    return null;
  }
  const date = new Date(time > 1e12 ? time : time * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/**
 * The owner's account age, karma and trophies, for the "Redditor since"
 * panel. Kept for a few hours so busy posts don't ask Reddit every time.
 * Null when they can't be had; the card then leaves the panel out.
 */
export const redditStats = async (
  username: string
): Promise<RedditStats | null> => {
  if (!username) return null;
  try {
    const cached = await redis.get(statsKey(username));
    if (cached) {
      const parsed: unknown = JSON.parse(cached);
      if (parsed === null) return null;
      // Read back through the same checks the client uses.
      const stats = parseStats(parsed);
      if (stats) return stats;
    }
    const stats = await fetchRedditStats(username);
    await redis.set(statsKey(username), JSON.stringify(stats), {
      expiration: new Date(Date.now() + STATS_TTL_MS),
    });
    return stats;
  } catch (error) {
    console.error(`Could not load stats for u/${username}: ${String(error)}`);
    return null;
  }
};

/** The owner's Snoo, '' when they have none, or null when Reddit can't be asked. */
const findRedditAvatar = async (username: string): Promise<string | null> => {
  if (!username) return '';
  try {
    return (await reddit.getSnoovatarUrl(username)) ?? '';
  } catch (error) {
    console.error(
      `Could not load the avatar for u/${username}: ${String(error)}`
    );
    return null;
  }
};

export const redditAvatar = async (username: string): Promise<string> =>
  (await findRedditAvatar(username)) ?? '';

/**
 * Reddit's spelling of a subreddit's name and its icon. A subreddit that
 * can't be looked up (private, banned, misspelt) keeps the name as typed and
 * gets no icon, so the card shows the theme's own icon instead.
 */
export const lookUpCommunity = async (name: string): Promise<CommunityLookup> =>
  (await findCommunity(name)) ?? { name, icon: '' };

/** Like lookUpCommunity, but null when Reddit can't be asked. */
const findCommunity = async (name: string): Promise<CommunityLookup | null> => {
  try {
    const info = await reddit.getSubredditInfoByName(name);
    if (!info.id) return { name, icon: '' };
    const styles = await reddit.getSubredditStyles(info.id);
    return { name: info.name ?? name, icon: styles.icon ?? '' };
  } catch (error) {
    console.error(`Could not look up r/${name}: ${String(error)}`);
    return null;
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

/** How long a card's Reddit avatar and community icons are kept before they're looked up again. */
const PICTURES_TTL_MS = 6 * 60 * 60 * 1000;

/**
 * Picks up a new Snoo or a community's new icon: at most once every 6 hours
 * per card, on the first view after that. A lookup that fails keeps what's
 * saved. Like fillMissingIcons, it re-reads the card just before saving and
 * changes only these pictures, so an edit made in the meantime isn't lost.
 */
export const refreshPictures = async (
  postId: string,
  profile: Profile
): Promise<Profile> => {
  const fromReddit = usesRedditAvatar(profile.avatar);
  if (!fromReddit && profile.communities.length === 0) return profile;
  if (await redis.get(freshKey(postId))) return profile;
  await redis.set(freshKey(postId), '1', {
    expiration: new Date(Date.now() + PICTURES_TTL_MS),
  });
  const [avatar, icons] = await Promise.all([
    fromReddit ? findRedditAvatar(profile.username) : Promise.resolve(null),
    Promise.all(
      profile.communities.map(async (community) => {
        const found = await findCommunity(community.name);
        return found ? [[community.id, found.icon] as const] : [];
      })
    ),
  ]);
  const latest = (await loadCard(postId)).profile;
  const fresh = applyFreshPictures(latest, avatar, new Map(icons.flat()));
  if (fresh !== latest) await saveProfile(postId, fresh);
  return fresh;
};

/**
 * Whether a post no longer shows: deleted by its author, or removed by the
 * moderators, Reddit or the spam filter. A post Reddit can't find is gone too.
 */
const isGonePost = async (postId: PostId): Promise<boolean> => {
  try {
    const post = await reddit.getPostById(postId);
    return (
      post.removed ||
      post.spam ||
      post.authorName === '[deleted]' ||
      post.removedByCategory === 'deleted' ||
      post.removedByCategory === 'author'
    );
  } catch (error) {
    console.error(`Could not load card post ${postId}: ${String(error)}`);
    return true;
  }
};

/**
 * The user's card post in this subreddit, if it still shows. Each user may
 * have one card here; once it's deleted or removed they may make another.
 */
export const existingCard = async (userId: string): Promise<string | null> => {
  const postId = await redis.get(userCardKey(userId));
  if (!postId || !isPostId(postId)) return null;
  if (await isGonePost(postId)) {
    await redis.del(userCardKey(userId));
    return null;
  }
  return postId;
};

/**
 * Cards made before the one-card rule weren't recorded. When the owner opens
 * one, it's recorded as theirs, unless another card already is.
 */
export const recordOlderCard = async (
  userId: string,
  postId: string
): Promise<void> => {
  await redis.set(userCardKey(userId), postId, { nx: true });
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
    redis.set(userCardKey(owner.id), postId),
  ]);
};

export const newId = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
