import { useContext, useId, useState } from 'react';
import type { DraftPlayed, ProfileDraft } from '../../../shared/draft';
import {
  LIMITS,
  isRating,
  playedProblems,
  ratingText,
} from '../../../shared/profile';
import { Icon } from '../../card/icons';
import { Stars } from '../../card/parts';
import { PATHS } from '../../card/paths';
import { Problem, SectionHead, TextField } from '../controls';
import { GLYPHS } from '../glyphs';
import { ShowAllProblems } from '../showAll';
import { GUIDE, pickImage } from '../upload';

let made = 0;
/** A temporary id for a new game; the server gives it a real one on Save. */
const newGameId = () => `new-game-${Date.now().toString(36)}-${++made}`;

const isBlank = (game: DraftPlayed) =>
  !game.name.trim() && !game.cover && game.rating === 0;

type Props = {
  draft: ProfileDraft;
  /** The game open in the editor, if any. */
  editing: string | null;
  setEditing: (id: string | null) => void;
  setPlayed: (update: (games: DraftPlayed[]) => DraftPlayed[]) => void;
  /** Ids of games that can't be saved as they are. */
  badItems: ReadonlySet<string>;
};

/** The Games played tab: games the owner plays, each rated out of five. */
export const PlayedSection = ({
  draft,
  editing,
  setEditing,
  setPlayed,
  badItems,
}: Props) => {
  const open = draft.played.find((game) => game.id === editing);

  if (open) {
    return (
      <GameEditor
        key={open.id}
        game={open}
        setPlayed={setPlayed}
        close={() => {
          // A new game left empty isn't kept.
          if (isBlank(open)) {
            setPlayed((games) => games.filter((game) => game.id !== open.id));
          }
          setEditing(null);
        }}
      />
    );
  }

  const full = draft.played.length >= LIMITS.played;
  const add = () => {
    const id = newGameId();
    setPlayed((games) => [...games, { id, name: '', cover: '', rating: 0 }]);
    setEditing(id);
  };

  /** Swaps a game with the one before or after it. */
  const move = (id: string, by: -1 | 1) =>
    setPlayed((games) => {
      const at = games.findIndex((game) => game.id === id);
      const game = games[at];
      const other = games[at + by];
      if (!game || !other) return games;
      const next = [...games];
      next[at] = other;
      next[at + by] = game;
      return next;
    });

  return (
    <section className="ed-section" aria-label="Games played">
      <SectionHead
        title="Games played"
        aside="Games you play, with your rating out of 5. They get their own tab on the second side of your card."
      />
      {draft.played.length === 0 ? (
        <div className="ed-empty">
          <span className="ed-empty-doodle" aria-hidden>
            ↓
          </span>
          <p>
            No games yet. Add the one you can’t put down, or an all-time
            favourite!
          </p>
        </div>
      ) : (
        <ul className="ed-items">
          {draft.played.map((game, index) => (
            <li
              key={game.id}
              className={`ed-item${badItems.has(game.id) ? ' is-bad' : ''}`}
            >
              <button
                type="button"
                className="ed-item-main"
                onClick={() => setEditing(game.id)}
              >
                {game.cover ? (
                  <img className="ed-item-thumb" src={game.cover} alt="" />
                ) : (
                  <span className="ed-item-thumb ed-kind is-game">
                    <Icon d={PATHS.game} size={18} width={2.2} />
                  </span>
                )}
                <span className="ed-item-text">
                  <span className="ed-item-name">
                    {game.name.trim() || 'Untitled game'}
                  </span>
                  {badItems.has(game.id) ? (
                    <span className="ed-item-sub">Needs a fix: tap to see</span>
                  ) : (
                    <span className="ed-item-sub ed-played-stars">
                      <Stars rating={game.rating} />
                      {isRating(game.rating)
                        ? ratingText(game.rating)
                        : 'Not rated'}
                    </span>
                  )}
                </span>
                <Icon
                  d={PATHS.edit}
                  size={15}
                  width={2.2}
                  className="ed-item-edit"
                />
              </button>
              <span className="ed-item-moves">
                <button
                  type="button"
                  aria-label={`Move ${game.name || 'game'} up`}
                  disabled={index === 0}
                  onClick={() => move(game.id, -1)}
                >
                  <Icon d={GLYPHS.up} size={14} width={2.8} />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${game.name || 'game'} down`}
                  disabled={index === draft.played.length - 1}
                  onClick={() => move(game.id, 1)}
                >
                  <Icon d={GLYPHS.down} size={14} width={2.8} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {full ? (
        <p className="ed-hint">
          That’s {LIMITS.played}, the most a card can hold. Remove one to add
          another.
        </p>
      ) : (
        <button type="button" className="ed-add" onClick={add}>
          <Icon d={GLYPHS.plus} size={18} width={3} />
          Add a game
        </button>
      )}
    </section>
  );
};

/**
 * Five stars to tap: the left half of a star gives half a star. Each half
 * is its own radio button, so it works from the keyboard too.
 */
const StarPicker = ({
  value,
  onChange,
  problem,
}: {
  value: number;
  onChange: (rating: number) => void;
  problem: string | undefined;
}) => {
  const id = useId();
  const showAll = useContext(ShowAllProblems);
  return (
    <div className="ed-field">
      <p className="ed-label" id={id}>
        Your rating
      </p>
      <div className="ed-rate">
        <div className="ed-rate-stars" role="radiogroup" aria-labelledby={id}>
          {[1, 2, 3, 4, 5].map((place) => (
            <span
              key={place}
              className={`star ${value >= place ? 'is-full' : value >= place - 0.5 ? 'is-half' : 'is-none'}`}
            >
              <svg className="star-off" viewBox="0 0 24 24" aria-hidden>
                <path d={PATHS.star} />
              </svg>
              <svg className="star-on" viewBox="0 0 24 24" aria-hidden>
                <path d={PATHS.star} />
              </svg>
              {[place - 0.5, place].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  role="radio"
                  className={`ed-rate-half${rating === place ? ' is-right' : ''}`}
                  aria-checked={value === rating}
                  aria-label={`${ratingText(rating)} ${rating === 1 ? 'star' : 'stars'}`}
                  onClick={() => onChange(rating)}
                />
              ))}
            </span>
          ))}
        </div>
        <span className={`ed-rate-score${value > 0 ? '' : ' is-empty'}`}>
          {value > 0 ? `${ratingText(value)} / 5` : 'Tap a star'}
        </span>
      </div>
      <p className="ed-hint">Tap the left half of a star for half a star.</p>
      {problem && showAll && <Problem text={problem} />}
    </div>
  );
};

type EditorProps = {
  game: DraftPlayed;
  setPlayed: (update: (games: DraftPlayed[]) => DraftPlayed[]) => void;
  close: () => void;
};

/** Edits one played game. Changes show in the preview as they're made. */
const GameEditor = ({ game, setPlayed, close }: EditorProps) => {
  const [tried, setTried] = useState(false);
  // Problems show once Done is pressed, or once Save was.
  const showAll = useContext(ShowAllProblems) || tried;
  const [deleting, setDeleting] = useState(false);
  const [uploadProblem, setUploadProblem] = useState<string | null>(null);
  const problems = playedProblems(game);

  const update = (change: Partial<DraftPlayed>) =>
    setPlayed((games) =>
      games.map((entry) =>
        entry.id === game.id ? { ...entry, ...change } : entry
      )
    );

  const done = () => {
    if (Object.values(problems).some(Boolean)) {
      setTried(true);
      return;
    }
    close();
  };

  const remove = () => {
    if (!deleting) {
      setDeleting(true);
      return;
    }
    setPlayed((games) => games.filter((entry) => entry.id !== game.id));
    close();
  };

  const upload = () => {
    setUploadProblem(null);
    pickImage(`Cover for ${game.name.trim() || 'your game'}`, GUIDE.cover)
      .then((src) => {
        if (src) update({ cover: src });
      })
      .catch((error: unknown) => {
        console.error(error);
        setUploadProblem('The picture form couldn’t open. Try again.');
      });
  };

  return (
    <ShowAllProblems.Provider value={showAll}>
      <section className="ed-section ed-item-editor" aria-label="Edit game">
        <div className="ed-item-top">
          <button type="button" className="ed-btn is-ghost" onClick={close}>
            <Icon d={GLYPHS.back} size={15} width={2.8} />
            All games
          </button>
          <span className="ed-kind-badge is-game">
            <Icon d={PATHS.game} size={13} width={2.4} />
            Played
          </span>
        </div>
        <TextField
          label="Name"
          value={game.name}
          max={LIMITS.name}
          autoFocus={!game.name}
          placeholder="Grand Theft Auto V"
          problem={problems.name}
          onChange={(name) => update({ name })}
        />
        <StarPicker
          value={game.rating}
          onChange={(rating) => update({ rating })}
          problem={problems.rating}
        />
        <div className="ed-card">
          <p className="ed-label">Cover picture</p>
          <div className={`ed-pic${game.cover ? '' : ' is-empty'}`}>
            {game.cover ? (
              <>
                <img
                  className="ed-pic-fill"
                  src={game.cover}
                  alt=""
                  aria-hidden
                />
                <img className="ed-pic-main" src={game.cover} alt="Cover" />
              </>
            ) : (
              <span>
                <Icon d={PATHS.game} size={24} width={2} />
                Optional: without one, your card shows a game icon.
              </span>
            )}
          </div>
          <div className="ed-row">
            <button type="button" className="ed-btn is-mint" onClick={upload}>
              <Icon d={GLYPHS.upload} size={15} width={2.6} />
              {game.cover ? 'Change' : 'Upload'}
            </button>
            {game.cover && (
              <button
                type="button"
                className="ed-btn is-ghost"
                onClick={() => update({ cover: '' })}
              >
                <Icon d={GLYPHS.trash} size={15} width={2.2} />
                Remove
              </button>
            )}
          </div>
          <p className="ed-hint">{GUIDE.cover}</p>
          {uploadProblem && <p className="ed-problem">{uploadProblem}</p>}
        </div>
        <div className="ed-item-end">
          <button type="button" className="ed-btn is-primary" onClick={done}>
            <Icon d={GLYPHS.check} size={16} width={3} />
            Done
          </button>
          <button
            type="button"
            className={`ed-btn is-danger${deleting ? ' is-sure' : ''}`}
            onClick={remove}
            onBlur={() => setDeleting(false)}
          >
            <Icon d={GLYPHS.trash} size={15} width={2.2} />
            {deleting ? 'Tap again to delete' : 'Delete this game'}
          </button>
        </div>
      </section>
    </ShowAllProblems.Provider>
  );
};
