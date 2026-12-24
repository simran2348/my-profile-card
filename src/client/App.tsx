import { showToast } from '@devvit/web/client';
import { useEffect, useState } from 'react';
import type { ProfileResponse, ThemeId } from '../shared/profile';
import { fetchProfile } from './api';
import { Icon } from './card/icons';
import { PATHS } from './card/paths';
import { editCard } from './editor';
import { prepareCard, type Theme } from './prepare';
import { Stage } from './Stage';

/** Fills the space around the board when the post is wider than the design. */
const BACKGROUNDS: Record<ThemeId, string> = {
  nitro: '#0d0e12',
  arcade: '#0b0b1a',
  holo: '#0c0b10',
  synthwave: '#120624',
  terminal: '#060a08',
  scrapbook: '#efe3cf',
  vinyl: '#17110d',
  sakura: '#fbf6ef',
  deepsea: '#041a33',
};

type Load =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: ProfileResponse; Theme: Theme };

const Message = ({ text }: { text: string }) => (
  <div className="app-message" role="status">
    {text}
  </div>
);

export const App = () => {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let live = true;
    // The loader stays up until the theme, its fonts and pictures are in.
    fetchProfile()
      .then(async (data) => {
        const Theme = await prepareCard(data.profile);
        if (live) setLoad({ status: 'ready', data, Theme });
      })
      .catch(
        (error: unknown) =>
          live &&
          setLoad({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'The card couldn’t load.',
          })
      );
    return () => {
      live = false;
    };
  }, []);

  if (load.status === 'loading') return <Message text="Loading card…" />;
  if (load.status === 'error') return <Message text={load.message} />;

  const { profile, isOwner } = load.data;
  const { Theme } = load;

  const edit = () => {
    if (editing) return;
    setEditing(true);
    void editCard(profile)
      .then(async (saved) => {
        if (!saved) return;
        // The current card stays up until the new look has loaded.
        const Next = await prepareCard(saved);
        setLoad({
          status: 'ready',
          data: { profile: saved, isOwner },
          Theme: Next,
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        showToast('Saved, but the card couldn’t refresh. Open the post again.');
      })
      .finally(() => setEditing(false));
  };

  return (
    <>
      <Stage background={BACKGROUNDS[profile.theme]}>
        {(mobile) => <Theme profile={profile} mobile={mobile} />}
      </Stage>
      {isOwner && (
        <button
          className="owner-edit"
          data-skip-autoplay
          onClick={edit}
          disabled={editing}
          aria-label="Edit your card"
        >
          <Icon d={PATHS.edit} size={14} width={2.2} />
          <span>Edit</span>
        </button>
      )}
    </>
  );
};
