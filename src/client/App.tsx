import { requestExpandedMode, showToast } from '@devvit/web/client';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  shownProfile,
  type Profile,
  type ProfileResponse,
  type RedditStats,
  type ThemeId,
} from '../shared/profile';
import { fetchProfile } from './api';
import { listenForSaves } from './cardChannel';
import { RedditStatsContext } from './card/stats';
import { Icon } from './card/icons';
import { PATHS } from './card/paths';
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

/** Three bouncing dots, the same as the editor shows while it opens. */
const Loading = () => (
  <div className="app-message app-loading" role="status">
    <span className="app-dots" aria-hidden>
      <i />
      <i />
      <i />
    </span>
    Loading card…
  </div>
);

export const App = () => {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  /** The profile on screen, to tell whether a fresh copy changed anything. */
  const shownJson = useRef('');
  /** The owner's Reddit stats, kept for cards that arrive without them. */
  const lastStats = useRef<RedditStats | null>(null);

  useEffect(() => {
    let live = true;
    // The loader stays up until the theme, its fonts and pictures are in.
    fetchProfile()
      .then(async (data) => {
        const Theme = await prepareCard(data.profile);
        if (!live) return;
        shownJson.current = JSON.stringify(data.profile);
        lastStats.current = data.stats;
        setLoad({ status: 'ready', data, Theme });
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

  // The editor opens in expanded view, in a frame of its own. A save there
  // reaches this card straight away; coming back to the post also checks for
  // changes, in case the message was missed.
  useEffect(() => {
    let live = true;
    const show = async (
      profile: Profile,
      isOwner: boolean,
      stats: RedditStats | null
    ) => {
      const json = JSON.stringify(profile);
      const sameStats =
        JSON.stringify(stats) === JSON.stringify(lastStats.current);
      if (json === shownJson.current && sameStats) return;
      // The current card stays up until the new look has loaded.
      const Theme = await prepareCard(profile);
      if (!live) return;
      shownJson.current = json;
      lastStats.current = stats;
      setLoad({ status: 'ready', data: { profile, isOwner, stats }, Theme });
    };
    // A save in the editor sends only the card; the stats stay as they were.
    const stop = listenForSaves((profile) => {
      show(profile, true, lastStats.current).catch((error: unknown) =>
        console.error(error)
      );
    });
    const refresh = () => {
      if (document.hidden) return;
      fetchProfile()
        .then((data) => show(data.profile, data.isOwner, data.stats))
        .catch((error: unknown) => console.error(error));
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      live = false;
      stop();
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  if (load.status === 'loading') return <Loading />;
  if (load.status === 'error') return <Message text={load.message} />;

  const { profile, isOwner, stats } = load.data;
  const { Theme } = load;

  /** Opens the editor in expanded view. Must run straight from the tap. */
  const edit = (event: MouseEvent<HTMLButtonElement>) => {
    try {
      requestExpandedMode(event.nativeEvent, 'editor', {
        title: 'Edit your card',
      });
    } catch (error) {
      console.error(error);
      showToast('The editor couldn’t open. Try again.');
    }
  };

  return (
    <>
      <RedditStatsContext.Provider value={stats}>
        <Stage background={BACKGROUNDS[profile.theme]}>
          {(mobile) => (
            <Theme profile={shownProfile(profile)} mobile={mobile} />
          )}
        </Stage>
      </RedditStatsContext.Provider>
      {isOwner && (
        <button
          className="owner-edit"
          onClick={edit}
          aria-label="Edit your card"
        >
          <Icon d={PATHS.edit} size={14} width={2.2} />
          <span>Edit</span>
        </button>
      )}
    </>
  );
};
