import { showForm, showToast } from '@devvit/web/client';
import type { FormField } from '@devvit/web/shared';
import {
  ITEM_KINDS,
  LIMITS,
  NITRO_EFFECTS,
  SOCIAL_KINDS,
  SOCIAL_LABELS,
  THEME_IDS,
  THEME_LABELS,
  communitiesProblem,
  parseEdit,
  socialInput,
  socialProblem,
  splitCommunities,
  statusProblem,
  type Item,
  type ItemKind,
  type NitroEffect,
  type Profile,
  type SocialKind,
} from '../shared/profile';
import { SONGS, themeSong } from '../shared/library';
import { sendEdit } from './api';

// The owner edits the card through a chain of Reddit forms: a menu of
// changes, then one form for the chosen change. Form values come back
// untyped, so each edit is rebuilt as plain data and checked by `parseEdit`.

/** The "none" choice in the song picker. */
const NONE = 'none';

const KIND_LABELS: Record<ItemKind, string> = {
  app: 'App',
  game: 'Game',
  tool: 'Tool',
};

// Upload guidance. Each size covers the crop of every theme, on phones and
// bigger screens alike.
const GUIDE = {
  avatar:
    'Square, at least 256 × 256 px (512 × 512 is ideal). PNG, JPG or GIF. It is cut to a circle in most themes, so keep your face or logo in the centre.',
  banner:
    'Best size: 1500 × 500 px (3:1). PNG, JPG or GIF, ideally under 5 MB. Every theme crops it, so keep faces and text inside the middle 1200 × 240 px. In most themes your name sits over the left side, so pictures with the subject in the centre or on the right work best.',
  preview:
    'Best size: 1200 × 400 px (3:1). PNG, JPG or GIF; a GIF plays in the card. Each theme trims the edges to fit, phones most of all, so keep the important part inside the middle 640 × 340 px.',
};
const NITRO_LABELS: Record<NitroEffect, string> = {
  starfall: 'Starfall',
  hearts: 'Hearts',
  snow: 'Snow',
};

const first = (value: unknown): string =>
  Array.isArray(value) && typeof value[0] === 'string' ? value[0] : '';
const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

/** Shows a form and returns its values, or null when it was cancelled. */
const ask = async (
  title: string,
  fields: FormField[],
  options: { acceptLabel?: string; description?: string } = {}
): Promise<Record<string, unknown> | null> => {
  const result = await showForm({ title, fields, ...options });
  if (result.action !== 'SUBMITTED') return null;
  const values: Record<string, unknown> = { ...result.values };
  return values;
};

type DetailsDraft = {
  displayName: string;
  status: string;
  bio: string;
  pronouns: string;
  age: string;
  gender: string;
};

const detailsFields = (draft: DetailsDraft): FormField[] => [
  {
    type: 'string',
    name: 'displayName',
    label: 'Display name',
    required: true,
    defaultValue: draft.displayName,
  },
  {
    type: 'string',
    name: 'status',
    label: 'Status',
    helpText: `A short line under your name, like “Building a new game”. Up to ${LIMITS.status} characters; leave it empty to hide it.`,
    defaultValue: draft.status,
  },
  {
    type: 'paragraph',
    name: 'bio',
    label: 'About you',
    helpText: `Up to ${LIMITS.bio} characters`,
    defaultValue: draft.bio,
  },
  {
    type: 'string',
    name: 'pronouns',
    label: 'Pronouns',
    helpText: 'Like she/her, he/him or they/them',
    defaultValue: draft.pronouns,
  },
  {
    type: 'string',
    name: 'age',
    label: 'Age',
    helpText: `A number from ${LIMITS.ageMin} to ${LIMITS.ageMax}`,
    defaultValue: draft.age,
  },
  {
    type: 'string',
    name: 'gender',
    label: 'Gender',
    helpText: 'In your own words',
    defaultValue: draft.gender,
  },
];

/**
 * Asks for the user details. A status that's too long brings the form back
 * with everything as typed, so nothing has to be entered twice.
 */
const askDetails = async (
  draft: DetailsDraft
): Promise<Record<string, unknown> | null> => {
  const values = await ask('User details', detailsFields(draft), {
    description:
      'Pronouns, age and gender are optional. Leave any of them empty to keep it off your card.',
  });
  if (!values) return null;
  const problem = statusProblem(values.status);
  if (!problem) return values;
  showToast(problem);
  return askDetails({
    displayName: text(values.displayName),
    status: text(values.status),
    bio: text(values.bio),
    pronouns: text(values.pronouns),
    age: text(values.age),
    gender: text(values.gender),
  });
};

/** What each social's box hints at while it's empty. */
const SOCIAL_HINTS: Record<SocialKind, string> = {
  github: 'username or link',
  x: '@handle or link',
  youtube: '@channel or link',
  discord: 'server invite link or username',
  instagram: 'username or link',
  twitch: 'username or link',
  tiktok: '@username or link',
  spotify: 'profile, artist or playlist link',
  linkedin: 'profile name or link',
  website: 'mysite.com',
};
const SOCIAL_HELP: Partial<Record<SocialKind, string>> = {
  discord:
    'A username has no page to open, so visitors tap it to copy your username.',
  spotify: 'Paste the link from Share → Copy link in Spotify.',
};

/** What's typed in each site's box. */
type SocialDraft = ReadonlyMap<SocialKind, string>;

/** The social links form, with every site's box filled from `draft`. */
const askSocials = async (draft: SocialDraft): Promise<SocialDraft | null> => {
  const values = await ask(
    'Social links',
    SOCIAL_KINDS.map((kind): FormField => {
      const help = SOCIAL_HELP[kind];
      return {
        type: 'string',
        name: kind,
        label: SOCIAL_LABELS[kind],
        placeholder: SOCIAL_HINTS[kind],
        defaultValue: draft.get(kind) ?? '',
        ...(help ? { helpText: help } : {}),
      };
    }),
    {
      acceptLabel: 'Save',
      description:
        'Fill in the ones you want on your card, as a username or a link. Leave a box empty to keep that site off your card.',
    }
  );
  if (!values) return null;
  const next: SocialDraft = new Map(
    SOCIAL_KINDS.map((kind): [SocialKind, string] => [kind, text(values[kind])])
  );
  const problem = SOCIAL_KINDS.map((kind) =>
    socialProblem(kind, next.get(kind) ?? '')
  ).find((found) => found !== null);
  if (!problem) return next;
  showToast(problem);
  return askSocials(next);
};

/** The add-communities form. Reopens with what was typed when it can't be used. */
const askCommunities = async (
  profile: Profile,
  typed: string
): Promise<string[] | null> => {
  const room = LIMITS.communities - profile.communities.length;
  const values = await ask(
    'Add communities you moderate',
    [
      {
        type: 'string',
        name: 'names',
        label: 'Subreddits',
        required: true,
        placeholder: 'r/devvit, r/gamedev',
        defaultValue: typed,
        helpText: `Separate them with commas. They show on the front of the card, under “Communities I moderate”, with each subreddit’s icon. Room for ${room} more.`,
      },
    ],
    { acceptLabel: 'Add' }
  );
  if (!values) return null;
  const names = splitCommunities(values.names);
  const problem = communitiesProblem(profile, names);
  if (!problem) return names;
  showToast(problem);
  return askCommunities(profile, text(values.names));
};

const itemLabel = (item: Item) => `${KIND_LABELS[item.kind]}: ${item.name}`;

const itemFields = (item: Item | undefined): FormField[] => {
  const fields: FormField[] = [
    {
      type: 'select',
      name: 'kind',
      label: 'Type',
      required: true,
      options: ITEM_KINDS.map((kind) => ({
        label: KIND_LABELS[kind],
        value: kind,
      })),
      defaultValue: [item?.kind ?? 'game'],
    },
    {
      type: 'string',
      name: 'name',
      label: 'Name',
      required: true,
      defaultValue: item?.name ?? '',
    },
    {
      type: 'string',
      name: 'sub',
      label: 'Short line',
      helpText: 'Shown under the name, like “Puzzle · 1 player”',
      defaultValue: item?.sub ?? '',
    },
    {
      type: 'paragraph',
      name: 'desc',
      label: 'Description',
      helpText: `A sentence or two (up to ${LIMITS.desc} characters)`,
      defaultValue: item?.desc ?? '',
    },
    {
      type: 'string',
      name: 'tags',
      label: 'Tags',
      helpText: `Up to ${LIMITS.tags}, separated by commas`,
      defaultValue: item?.tags.join(', ') ?? '',
    },
    {
      type: 'string',
      name: 'url',
      label: 'Link',
      helpText:
        'Where Play / Open / Use goes: a Reddit post, a store page or a website',
      defaultValue: item?.url ?? '',
    },
    {
      type: 'image',
      name: 'preview',
      label: 'Preview picture (optional)',
      helpText: GUIDE.preview,
    },
  ];
  if (item?.preview) {
    fields.push({
      type: 'boolean',
      name: 'clearPreview',
      label: 'Remove the current preview picture',
      defaultValue: false,
    });
  }
  return fields;
};

const itemInput = (values: Record<string, unknown>, item: Item | undefined) => {
  const uploaded = text(values.preview);
  const keep = values.clearPreview === true ? '' : (item?.preview ?? '');
  return {
    kind: first(values.kind),
    name: text(values.name),
    sub: text(values.sub),
    desc: text(values.desc),
    tags: text(values.tags),
    url: text(values.url),
    preview: uploaded || keep,
  };
};

const pickItem = async (
  profile: Profile,
  title: string,
  acceptLabel: string,
  extra: FormField[] = []
) => {
  const values = await ask(
    title,
    [
      {
        type: 'select',
        name: 'id',
        label: 'Which one?',
        required: true,
        options: profile.items.map((item) => ({
          label: itemLabel(item),
          value: item.id,
        })),
      },
      ...extra,
    ],
    { acceptLabel }
  );
  if (!values) return null;
  const item = profile.items.find((entry) => entry.id === first(values.id));
  return item ? { item, values } : null;
};

/** Asks which change to make, then collects it. Returns the raw edit. */
const collectEdit = async (profile: Profile): Promise<unknown> => {
  const hasItems = profile.items.length > 0;
  const choices = [
    {
      label: 'User details (name, bio, pronouns, age…)',
      value: 'details',
      show: true,
    },
    { label: 'Avatar', value: 'avatar', show: true },
    { label: 'Banner', value: 'banner', show: true },
    { label: 'Theme and effects', value: 'look', show: true },
    { label: 'Song', value: 'song', show: true },
    { label: 'Add an app, game or tool', value: 'addItem', show: true },
    { label: 'Edit an app, game or tool', value: 'updateItem', show: hasItems },
    {
      label: 'Reorder apps, games or tools',
      value: 'moveItem',
      show: profile.items.length > 1,
    },
    {
      label: 'Remove an app, game or tool',
      value: 'removeItem',
      show: hasItems,
    },
    { label: 'Social links', value: 'socials', show: true },
    {
      label: 'Add communities you moderate',
      value: 'addCommunities',
      show: profile.communities.length < LIMITS.communities,
    },
    {
      label: 'Remove a community',
      value: 'removeCommunity',
      show: profile.communities.length > 0,
    },
    {
      label: 'Remove everything and start fresh',
      value: 'clearAll',
      show: true,
    },
  ];
  const menu = await ask(
    'Edit your card',
    [
      {
        type: 'select',
        name: 'choice',
        label: 'What do you want to change?',
        required: true,
        options: choices
          .filter((choice) => choice.show)
          .map(({ label, value }) => ({ label, value })),
        defaultValue: ['details'],
      },
    ],
    { acceptLabel: 'Next' }
  );
  if (!menu) return null;

  switch (first(menu.choice)) {
    case 'details': {
      const values = await askDetails({
        displayName: profile.displayName,
        status: profile.status,
        bio: profile.bio,
        pronouns: profile.pronouns,
        age: profile.age === null ? '' : String(profile.age),
        gender: profile.gender,
      });
      return (
        values && {
          op: 'details',
          displayName: values.displayName,
          status: values.status,
          bio: values.bio,
          pronouns: values.pronouns,
          age: values.age,
          gender: values.gender,
        }
      );
    }
    case 'avatar': {
      const values = await ask('Avatar', [
        {
          type: 'image',
          name: 'avatar',
          label: 'Upload a picture',
          helpText: GUIDE.avatar,
        },
        {
          type: 'boolean',
          name: 'reddit',
          label: 'Use my Reddit avatar instead',
          defaultValue: false,
        },
      ]);
      if (!values) return null;
      if (values.reddit === true) return { op: 'avatar', avatar: '' };
      const avatar = text(values.avatar);
      if (!avatar) {
        showToast('No picture was chosen, so your avatar didn’t change.');
        return null;
      }
      return { op: 'avatar', avatar };
    }
    case 'banner': {
      const current = profile.banner;
      const fields: FormField[] = [
        {
          type: 'image',
          name: 'image',
          label: 'Upload an image or GIF',
          helpText: GUIDE.banner,
        },
      ];
      if (current) {
        fields.push({
          type: 'boolean',
          name: 'remove',
          label: 'Remove the banner',
          defaultValue: false,
        });
      }
      const values = await ask('Banner', fields, {
        description: 'The picture across the top of your card.',
      });
      if (!values) return null;
      if (values.remove === true) return { op: 'banner', banner: null };
      const image = text(values.image);
      if (image) return { op: 'banner', banner: image };
      showToast('No banner was chosen, so nothing changed.');
      return null;
    }
    case 'look': {
      const values = await ask('Theme and effects', [
        {
          type: 'select',
          name: 'theme',
          label: 'Theme',
          required: true,
          options: THEME_IDS.map((id) => ({
            label: THEME_LABELS[id],
            value: id,
          })),
          defaultValue: [profile.theme],
        },
        {
          type: 'boolean',
          name: 'effects',
          label: 'Show background effects (particles, petals, bubbles…)',
          defaultValue: profile.effects,
        },
        {
          type: 'select',
          name: 'nitroEffect',
          label: 'Nitro theme: particle style',
          options: NITRO_EFFECTS.map((id) => ({
            label: NITRO_LABELS[id],
            value: id,
          })),
          defaultValue: [profile.nitroEffect],
        },
      ]);
      return (
        values && {
          op: 'look',
          theme: first(values.theme),
          effects: values.effects === true,
          nitroEffect: first(values.nitroEffect),
        }
      );
    }
    case 'song': {
      const current = SONGS.find((song) => song.file === profile.song?.src);
      const suggested = themeSong(profile.theme);
      const values = await ask(
        'Song',
        [
          {
            type: 'select',
            name: 'songId',
            label: 'Song',
            required: true,
            options: [
              ...SONGS.map((song) => ({
                label: `${song.title} · ${song.artist}`,
                value: song.id,
              })),
              { label: 'No song (hide the song bar)', value: NONE },
            ],
            // The current song, else the one picked for this card's theme.
            defaultValue: [current?.id ?? suggested?.id ?? NONE],
          },
        ],
        {
          description:
            'Songs that come with the app. It plays on a loop when someone taps play, and the song bar has pause and mute buttons.',
        }
      );
      if (!values) return null;
      const songId = first(values.songId);
      return { op: 'song', songId: songId === NONE ? null : songId };
    }
    case 'addItem': {
      const values = await ask(
        'Add an app, game or tool',
        itemFields(undefined),
        { acceptLabel: 'Add' }
      );
      return values && { op: 'addItem', item: itemInput(values, undefined) };
    }
    case 'updateItem': {
      const picked = await pickItem(
        profile,
        'Edit an app, game or tool',
        'Next'
      );
      if (!picked) return null;
      const values = await ask(
        `Edit ${picked.item.name}`,
        itemFields(picked.item),
        { acceptLabel: 'Save' }
      );
      return (
        values && {
          op: 'updateItem',
          id: picked.item.id,
          item: itemInput(values, picked.item),
        }
      );
    }
    case 'moveItem': {
      const picked = await pickItem(profile, 'Reorder', 'Move', [
        {
          type: 'select',
          name: 'to',
          label: 'Move it',
          required: true,
          options: [
            { label: 'Up one place', value: 'up' },
            { label: 'Down one place', value: 'down' },
            { label: 'To the top of its list', value: 'top' },
          ],
          defaultValue: ['up'],
        },
      ]);
      return (
        picked && {
          op: 'moveItem',
          id: picked.item.id,
          to: first(picked.values.to),
        }
      );
    }
    case 'removeItem': {
      const picked = await pickItem(
        profile,
        'Remove an app, game or tool',
        'Remove'
      );
      return picked && { op: 'removeItem', id: picked.item.id };
    }
    case 'socials': {
      // Each site's box starts with what the card has for it now.
      const links = await askSocials(
        new Map(
          SOCIAL_KINDS.map((kind): [SocialKind, string] => {
            const social = profile.socials.find((entry) => entry.kind === kind);
            return [kind, social ? socialInput(social) : ''];
          })
        )
      );
      return (
        links && {
          op: 'socials',
          links: SOCIAL_KINDS.map((kind) => ({
            kind,
            value: links.get(kind) ?? '',
          })),
        }
      );
    }
    case 'addCommunities': {
      const names = await askCommunities(profile, '');
      return names && { op: 'addCommunities', names };
    }
    case 'removeCommunity': {
      const values = await ask(
        'Remove a community',
        [
          {
            type: 'select',
            name: 'id',
            label: 'Which one?',
            required: true,
            options: profile.communities.map((community) => ({
              label: `r/${community.name}`,
              value: community.id,
            })),
          },
        ],
        { acceptLabel: 'Remove' }
      );
      return values && { op: 'removeCommunity', id: first(values.id) };
    }
    case 'clearAll': {
      const values = await ask(
        'Start fresh?',
        [
          {
            type: 'boolean',
            name: 'sure',
            label: 'Yes, remove everything',
            defaultValue: false,
          },
        ],
        {
          acceptLabel: 'Remove everything',
          description:
            'This removes every app, game, tool, social link and subreddit, and the song. Your name, bio and theme stay.',
        }
      );
      return values?.sure === true ? { op: 'clearAll' } : null;
    }
    default:
      return null;
  }
};

/** Runs the edit forms. Resolves with the saved profile, or null if nothing changed. */
export const editCard = async (profile: Profile): Promise<Profile | null> => {
  let raw: unknown;
  try {
    raw = await collectEdit(profile);
  } catch (error) {
    console.error(error);
    showToast('The form couldn’t open. Try again.');
    return null;
  }
  if (!raw) return null;
  const edit = parseEdit(raw);
  if (!edit) {
    showToast('That change isn’t supported.');
    return null;
  }
  try {
    const { profile: saved } = await sendEdit(edit);
    showToast({ text: 'Saved', appearance: 'success' });
    return saved;
  } catch (error) {
    showToast(
      error instanceof Error ? error.message : 'Saving failed. Try again.'
    );
    return null;
  }
};
