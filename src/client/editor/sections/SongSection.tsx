import { useEffect, useRef, useState } from 'react';
import { CURRENT_SONG, type ProfileDraft } from '../../../shared/draft';
import { SONGS } from '../../../shared/library';
import { THEME_LABELS, type Song, type ThemeId } from '../../../shared/profile';
import { Icon, PlayPause } from '../../card/icons';
import { PATHS } from '../../card/paths';
import { resolveSrc } from '../../card/useSong';
import { SectionHead } from '../controls';
import { GLYPHS } from '../glyphs';

type Props = {
  draft: ProfileDraft;
  /** The card's song before editing, for a song that isn't in the library. */
  current: Song | null;
  change: (update: Partial<ProfileDraft>) => void;
};

const themeName = (id: ThemeId) => THEME_LABELS[id].split(' (')[0] ?? id;

/**
 * Plays one song at a time for a listen before picking it. Stops when
 * another is played, when it's tapped again, and when the section closes.
 */
const useListen = () => {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    []
  );

  const toggle = (id: string, file: string) => {
    audio.current?.pause();
    if (playing === id) {
      setPlaying(null);
      return;
    }
    const player = new Audio(resolveSrc(file));
    player.loop = true;
    player.addEventListener('ended', () => setPlaying(null));
    audio.current = player;
    setPlaying(id);
    player.play().catch(() => setPlaying(null));
  };
  return { playing, toggle };
};

export const SongSection = ({ draft, current, change }: Props) => {
  const listen = useListen();
  const suggested = SONGS.find((song) => song.theme === draft.theme)?.id;
  // A song from before the library, kept as it is unless another is picked.
  const custom =
    current && !SONGS.some((song) => song.file === current.src)
      ? current
      : null;

  return (
    <section className="ed-section" aria-label="Song">
      <SectionHead
        title="Pick a theme song"
        aside="It plays on a loop when someone taps the song bar on your card."
      />
      <div className="ed-songs" role="radiogroup" aria-label="Song">
        <button
          type="button"
          role="radio"
          aria-checked={draft.song === null}
          className={`ed-song is-none${draft.song === null ? ' is-on' : ''}`}
          onClick={() => change({ song: null })}
        >
          <span className="ed-song-disc" aria-hidden>
            <Icon d={GLYPHS.close} size={16} width={2.6} />
          </span>
          <span className="ed-song-text">
            <span className="ed-song-title">No song</span>
            <span className="ed-song-artist">Hide the song bar</span>
          </span>
        </button>
        {custom && (
          <button
            type="button"
            role="radio"
            aria-checked={draft.song === CURRENT_SONG}
            className={`ed-song is-none${draft.song === CURRENT_SONG ? ' is-on' : ''}`}
            onClick={() => change({ song: CURRENT_SONG })}
          >
            <span className="ed-song-disc" aria-hidden>
              <Icon d={PATHS.note} size={16} width={2.2} />
            </span>
            <span className="ed-song-text">
              <span className="ed-song-title">{custom.title}</span>
              <span className="ed-song-artist">
                {custom.artist || 'Your current song'}
              </span>
            </span>
          </button>
        )}
        {SONGS.map((song) => {
          const on = draft.song === song.id;
          const heard = listen.playing === song.id;
          return (
            <div key={song.id} className={`ed-song${on ? ' is-on' : ''}`}>
              <button
                type="button"
                className={`ed-song-play${heard ? ' is-playing' : ''}`}
                aria-label={
                  heard ? `Stop ${song.title}` : `Listen to ${song.title}`
                }
                onClick={() => listen.toggle(song.id, song.file)}
              >
                <PlayPause playing={heard} size={14} />
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                className="ed-song-pick"
                onClick={() => change({ song: song.id })}
              >
                <span className="ed-song-text">
                  <span className="ed-song-title">
                    {song.title}
                    {heard && (
                      <span className="ed-eq" aria-hidden>
                        <i />
                        <i />
                        <i />
                      </span>
                    )}
                  </span>
                  <span className="ed-song-artist">{song.artist}</span>
                </span>
                <span
                  className={`ed-song-tag${song.id === suggested ? ' is-match' : ''}`}
                >
                  {song.id === suggested ? '★ ' : ''}
                  {themeName(song.theme)}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
