import { useState } from 'react';
import type { ProfileDraft } from '../../../shared/draft';
import { LIMITS } from '../../../shared/profile';
import { Icon } from '../../card/icons';
import { PATHS } from '../../card/paths';
import { InfoNote, Problem, SectionHead, Toggle } from '../controls';
import { GLYPHS } from '../glyphs';
import { GUIDE, pickImage } from '../upload';

type Props = {
  draft: ProfileDraft;
  change: (update: Partial<ProfileDraft>) => void;
  /** The photo the preview shows. */
  showing: number;
  /** Shows a photo in the preview. */
  show: (index: number) => void;
  /** What's stopping the gallery from saving, if anything. */
  problem: string | undefined;
};

/** Moves the entry at `from` one place along, by `step`. */
const move = (list: readonly string[], from: number, step: number) => {
  const to = from + step;
  const moved = list[from];
  if (moved === undefined || to < 0 || to >= list.length) return [...list];
  const next = list.filter((_, index) => index !== from);
  next.splice(to, 0, moved);
  return next;
};

export const GallerySection = ({
  draft,
  change,
  showing,
  show,
  problem,
}: Props) => {
  const [uploadProblem, setUploadProblem] = useState<string | null>(null);
  const photos = draft.photos;
  const full = photos.length >= LIMITS.photos;

  const add = () => {
    setUploadProblem(null);
    pickImage(`Photo ${photos.length + 1} of ${LIMITS.photos}`, GUIDE.photo)
      .then((src) => {
        if (!src) return;
        if (photos.includes(src)) {
          setUploadProblem('That photo is already in your gallery.');
          return;
        }
        change({ photos: [...photos, src] });
        show(photos.length);
      })
      .catch((error: unknown) => {
        console.error(error);
        setUploadProblem('The picture form couldn’t open. Try again.');
      });
  };

  const remove = (index: number) => {
    change({ photos: photos.filter((_, at) => at !== index) });
    show(Math.max(0, Math.min(index, photos.length - 2)));
  };

  const shift = (index: number, step: number) => {
    change({ photos: move(photos, index, step) });
    show(index + step);
  };

  return (
    <section className="ed-section" aria-label="Photo gallery">
      <SectionHead
        title="Your photo wall"
        aside="Up to 5 photos or GIFs that people flip through on your profile."
      />
      <Toggle
        label="Show my gallery"
        hint={
          draft.gallery
            ? 'On: your photos show on your profile.'
            : 'Off: your profile shows hobbies, links and your song.'
        }
        on={draft.gallery}
        onChange={(gallery) => change({ gallery })}
      />
      <InfoNote>
        While the gallery is on, it takes the place of your{' '}
        <b>hobbies, social links and song</b> on your profile. Nothing is
        deleted: turn the gallery off and they come back just as they were.
      </InfoNote>

      <div className="ed-card">
        <div className="ed-field-head">
          <p className="ed-label">Photos</p>
          <span className="ed-count">
            {photos.length}/{LIMITS.photos}
          </span>
        </div>
        <ol className="ed-photos">
          {photos.map((src, index) => (
            <li
              key={src}
              className={`ed-photo${index === showing ? ' is-showing' : ''}`}
            >
              <button
                type="button"
                className="ed-photo-pic"
                aria-label={`Show photo ${index + 1} in the preview`}
                onClick={() => show(index)}
              >
                <img className="ed-pic-fill" src={src} alt="" />
                <img className="ed-pic-main" src={src} alt="" />
                <span className="ed-photo-num">{index + 1}</span>
              </button>
              <div className="ed-photo-tools">
                <button
                  type="button"
                  aria-label={`Move photo ${index + 1} earlier`}
                  disabled={index === 0}
                  onClick={() => shift(index, -1)}
                >
                  <Icon d={PATHS.left} size={14} width={2.6} />
                </button>
                <button
                  type="button"
                  className="is-danger"
                  aria-label={`Remove photo ${index + 1}`}
                  onClick={() => remove(index)}
                >
                  <Icon d={GLYPHS.trash} size={14} width={2.4} />
                </button>
                <button
                  type="button"
                  aria-label={`Move photo ${index + 1} later`}
                  disabled={index === photos.length - 1}
                  onClick={() => shift(index, 1)}
                >
                  <Icon d={PATHS.right} size={14} width={2.6} />
                </button>
              </div>
            </li>
          ))}
          {!full && (
            <li className="ed-photo is-add">
              <button
                type="button"
                className="ed-photo-pic"
                onClick={add}
                aria-label="Add a photo"
              >
                <Icon d={GLYPHS.plus} size={22} width={2.6} />
                <span>Add photo</span>
              </button>
            </li>
          )}
        </ol>
        <p className="ed-hint">
          {full
            ? `That’s ${LIMITS.photos}: the most there’s room for. Remove one to add another.`
            : photos.length === 0
              ? 'No photos yet. Add one to start your gallery.'
              : 'Tap a photo to see it in the preview. The arrows change the order it shows in.'}
        </p>
      </div>
      <p className="ed-hint ed-guide">{GUIDE.photo}</p>
      {problem && <Problem text={problem} />}
      {uploadProblem && <Problem text={uploadProblem} />}
    </section>
  );
};
