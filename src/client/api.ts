import {
  parseProfileResponse,
  readError,
  type ProfileEdit,
  type ProfileResponse,
} from '../shared/profile';

const read = async (response: Response): Promise<ProfileResponse> => {
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // An empty or non-JSON body is reported by status below.
  }
  if (!response.ok) {
    throw new Error(
      readError(data) ?? `The card couldn’t load (error ${response.status}).`
    );
  }
  return parseProfileResponse(data);
};

export const fetchProfile = async (): Promise<ProfileResponse> =>
  read(await fetch('/api/profile'));

export const sendEdit = async (edit: ProfileEdit): Promise<ProfileResponse> =>
  read(
    await fetch('/api/edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(edit),
    })
  );
