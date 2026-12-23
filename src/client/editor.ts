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
  parseEdit,
  type Item,
  type ItemKind,
  type NitroEffect,
  type Profile,
} from '../shared/profile';
import { sendEdit } from './api';

// The owner edits the card through a chain of Reddit forms: a menu of
// changes, then one form for the chosen change. Form values come back
// untyped, so each edit is rebuilt as plain data and checked by `parseEdit`.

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
    'Best size: 1200 × 400 px (3:1). PNG, JPG or GIF. The card shows it as a wide strip, so keep the important part in the middle 900 × 200 px.',
  video:
    'MP4 or WebM, 1500 × 500 px (3:1), 3–10 seconds; it plays muted on a loop. Use a file name from the app’s public/banners folder, like intro.mp4. Reddit blocks videos from other websites inside posts, so a GIF upload is the easiest way to animate a banner.',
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
      label: 'Screenshot for the live preview (optional)',
      helpText: GUIDE.preview,
    },
  ];
  if (item?.preview) {
    fields.push({
      type: 'boolean',
      name: 'clearPreview',
      label: 'Remove the current screenshot',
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
    { label: 'Add a social link', value: 'addSocial', show: true },
    {
      label: 'Remove a social link',
      value: 'removeSocial',
      show: profile.socials.length > 0,
    },
    { label: 'Add a subreddit', value: 'addCommunity', show: true },
    {
      label: 'Remove a subreddit',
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
      const values = await ask(
        'User details',
        [
          {
            type: 'string',
            name: 'displayName',
            label: 'Display name',
            required: true,
            defaultValue: profile.displayName,
          },
          {
            type: 'string',
            name: 'status',
            label: 'Status',
            helpText:
              'A short line after your username, like “Building a new game”',
            defaultValue: profile.status,
          },
          {
            type: 'paragraph',
            name: 'bio',
            label: 'About you',
            helpText: `Up to ${LIMITS.bio} characters`,
            defaultValue: profile.bio,
          },
          {
            type: 'string',
            name: 'pronouns',
            label: 'Pronouns',
            helpText: 'Like she/her, he/him or they/them',
            defaultValue: profile.pronouns,
          },
          {
            type: 'string',
            name: 'age',
            label: 'Age',
            helpText: `A number from ${LIMITS.ageMin} to ${LIMITS.ageMax}`,
            defaultValue: profile.age === null ? '' : String(profile.age),
          },
          {
            type: 'string',
            name: 'gender',
            label: 'Gender',
            helpText: 'In your own words',
            defaultValue: profile.gender,
          },
        ],
        {
          description:
            'Pronouns, age and gender are optional. Leave any of them empty to keep it off your card.',
        }
      );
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
        {
          type: 'string',
          name: 'video',
          label: 'Or use a video instead',
          helpText: GUIDE.video,
          defaultValue: current?.kind === 'video' ? current.src : '',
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
        description:
          'The picture across the top of your card. An upload is used first; otherwise the video.',
      });
      if (!values) return null;
      if (values.remove === true) return { op: 'banner', banner: null };
      const image = text(values.image);
      if (image) return { op: 'banner', banner: { kind: 'image', src: image } };
      const video = text(values.video).trim();
      if (video) return { op: 'banner', banner: { kind: 'video', src: video } };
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
      const song = profile.song;
      const values = await ask('Song', [
        {
          type: 'string',
          name: 'title',
          label: 'Song title',
          defaultValue: song?.title ?? '',
        },
        {
          type: 'string',
          name: 'artist',
          label: 'Artist',
          defaultValue: song?.artist ?? '',
        },
        {
          type: 'string',
          name: 'src',
          label: 'Audio file (optional)',
          helpText:
            'A file name from the app’s public/audio folder, like my-song.mp3. Reddit blocks audio from other websites inside posts, so links to them won’t play. Leave empty to show the song without sound.',
          defaultValue: song?.src ?? '',
        },
        {
          type: 'boolean',
          name: 'remove',
          label: 'Hide the song bar',
          defaultValue: false,
        },
      ]);
      if (!values) return null;
      if (values.remove === true || !text(values.title).trim())
        return { op: 'song', song: null };
      return {
        op: 'song',
        song: { title: values.title, artist: values.artist, src: values.src },
      };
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
    case 'addSocial': {
      const values = await ask(
        'Add a social link',
        [
          {
            type: 'select',
            name: 'kind',
            label: 'Site',
            required: true,
            options: SOCIAL_KINDS.map((kind) => ({
              label: SOCIAL_LABELS[kind],
              value: kind,
            })),
            defaultValue: ['github'],
          },
          {
            type: 'string',
            name: 'handle',
            label: 'Username or link',
            required: true,
            helpText:
              'For Discord, a server invite link, or your username (visitors can copy it)',
          },
        ],
        { acceptLabel: 'Add' }
      );
      return (
        values && {
          op: 'addSocial',
          kind: first(values.kind),
          handle: values.handle,
        }
      );
    }
    case 'removeSocial': {
      const values = await ask(
        'Remove a social link',
        [
          {
            type: 'select',
            name: 'id',
            label: 'Which one?',
            required: true,
            options: profile.socials.map((social) => ({
              label: `${SOCIAL_LABELS[social.kind]}: ${social.handle}`,
              value: social.id,
            })),
          },
        ],
        { acceptLabel: 'Remove' }
      );
      return values && { op: 'removeSocial', id: first(values.id) };
    }
    case 'addCommunity': {
      const values = await ask(
        'Add a subreddit',
        [
          {
            type: 'string',
            name: 'name',
            label: 'Subreddit',
            required: true,
            helpText: 'Like r/devvit',
          },
          { type: 'string', name: 'desc', label: 'What it’s about (optional)' },
        ],
        { acceptLabel: 'Add' }
      );
      return (
        values && { op: 'addCommunity', name: values.name, desc: values.desc }
      );
    }
    case 'removeCommunity': {
      const values = await ask(
        'Remove a subreddit',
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
