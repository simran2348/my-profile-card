import type { ProfileDraft } from '../shared/draft';
import {
  isRecord,
  parseProfileResponse,
  readError,
  type ProfileResponse,
} from '../shared/profile';

/** The response's JSON, or an error that says what went wrong. */
const readJson = async (response: Response, fallback: string) => {
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // An empty or non-JSON body is reported by status below.
  }
  if (!response.ok) {
    throw new Error(
      readError(data) ?? `${fallback} (error ${response.status}).`
    );
  }
  return data;
};

export const fetchProfile = async (): Promise<ProfileResponse> =>
  parseProfileResponse(
    await readJson(await fetch('/api/profile'), 'The card couldn’t load')
  );

/** Saves the editor's draft. Resolves with the card as it was stored. */
export const saveDraft = async (
  draft: ProfileDraft
): Promise<ProfileResponse> =>
  parseProfileResponse(
    await readJson(
      await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      }),
      'Saving failed'
    )
  );

/** A subreddit's name as Reddit spells it and its icon ('' for none). */
export const lookUpSubreddit = async (
  name: string
): Promise<{ name: string; icon: string }> => {
  const data = await readJson(
    await fetch(`/api/subreddit?name=${encodeURIComponent(name)}`),
    'That subreddit couldn’t be looked up'
  );
  return isRecord(data) &&
    typeof data.name === 'string' &&
    typeof data.icon === 'string'
    ? { name: data.name, icon: data.icon }
    : { name, icon: '' };
};

/** The card owner's Reddit avatar, or '' when they have none. */
export const fetchRedditAvatar = async (): Promise<string> => {
  const data = await readJson(
    await fetch('/api/reddit-avatar'),
    'Your Reddit avatar couldn’t be loaded'
  );
  return isRecord(data) && typeof data.avatar === 'string' ? data.avatar : '';
};
