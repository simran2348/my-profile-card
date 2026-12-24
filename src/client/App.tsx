import {
  Suspense,
  lazy,
  useEffect,
  useState,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';
import type { ProfileResponse, ThemeId } from '../shared/profile';
import { fetchProfile } from './api';
import { Icon } from './card/icons';
import { PATHS } from './card/paths';
import { editCard } from './editor';
import { Stage } from './Stage';
import type { ThemeProps } from './themes/types';

// Each theme is its own chunk, so the feed only downloads the one it shows.
const THEMES: Record<
  ThemeId,
  LazyExoticComponent<ComponentType<ThemeProps>>
> = {
  nitro: lazy(() =>
    import('./themes/nitro/Nitro').then((m) => ({ default: m.Nitro }))
  ),
  arcade: lazy(() =>
    import('./themes/arcade/Arcade').then((m) => ({ default: m.Arcade }))
  ),
  holo: lazy(() =>
    import('./themes/holo/Holo').then((m) => ({ default: m.Holo }))
  ),
  synthwave: lazy(() =>
    import('./themes/synthwave/Synthwave').then((m) => ({
      default: m.Synthwave,
    }))
  ),
  terminal: lazy(() =>
    import('./themes/terminal/Terminal').then((m) => ({ default: m.Terminal }))
  ),
  scrapbook: lazy(() =>
    import('./themes/scrapbook/Scrapbook').then((m) => ({
      default: m.Scrapbook,
    }))
  ),
  vinyl: lazy(() =>
    import('./themes/vinyl/Vinyl').then((m) => ({ default: m.Vinyl }))
  ),
  sakura: lazy(() =>
    import('./themes/sakura/Sakura').then((m) => ({ default: m.Sakura }))
  ),
  deepsea: lazy(() =>
    import('./themes/deepsea/DeepSea').then((m) => ({ default: m.DeepSea }))
  ),
};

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
  | { status: 'ready'; data: ProfileResponse };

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
    fetchProfile()
      .then((data) => live && setLoad({ status: 'ready', data }))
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
  const Theme = THEMES[profile.theme];

  const edit = () => {
    if (editing) return;
    setEditing(true);
    void editCard(profile)
      .then((saved) => {
        if (saved)
          setLoad({ status: 'ready', data: { profile: saved, isOwner } });
      })
      .finally(() => setEditing(false));
  };

  return (
    <>
      <Stage background={BACKGROUNDS[profile.theme]}>
        {(mobile) => (
          <Suspense fallback={null}>
            <Theme profile={profile} mobile={mobile} />
          </Suspense>
        )}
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
