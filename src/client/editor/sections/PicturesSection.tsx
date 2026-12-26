import { useState } from 'react';
import type { ProfileDraft } from '../../../shared/draft';
import { Icon } from '../../card/icons';
import { Problem, SectionHead } from '../controls';
import { GLYPHS } from '../glyphs';
import { GUIDE, pickImage } from '../upload';

type Props = {
  draft: ProfileDraft;
  /** The owner's Reddit avatar: null while it's fetched, '' if there's none. */
  redditAvatar: string | null;
  /** The first letter of the display name, for an empty avatar. */
  initial: string;
  change: (update: Partial<ProfileDraft>) => void;
};

export const PicturesSection = ({
  draft,
  redditAvatar,
  initial,
  change,
}: Props) => {
  const [problem, setProblem] = useState<string | null>(null);
  const avatar = draft.avatar || redditAvatar;
  const usingReddit = !draft.avatar;
  const hint = !usingReddit
    ? 'A picture you uploaded.'
    : redditAvatar === null
      ? 'Fetching your Reddit avatar…'
      : redditAvatar
        ? 'Your Reddit avatar.'
        : `No Reddit avatar found, so your card shows “${initial}”.`;

  /** Opens Reddit's picture form; a picture that comes back goes in `field`. */
  const upload = (field: 'avatar' | 'banner') => {
    setProblem(null);
    pickImage(field === 'avatar' ? 'Your avatar' : 'Your banner', GUIDE[field])
      .then((src) => {
        if (src) change({ [field]: src });
      })
      .catch((error: unknown) => {
        console.error(error);
        setProblem('The picture form couldn’t open. Try again.');
      });
  };

  return (
    <section className="ed-section" aria-label="Pictures">
      <SectionHead
        title="Picture day"
        aside="Say cheese. Uploads open Reddit’s picture picker."
      />
      <div className="ed-card ed-avatar-row">
        <div className="ed-avatar" aria-hidden>
          {avatar ? <img src={avatar} alt="" /> : <span>{initial}</span>}
          {usingReddit && (
            <span className="ed-avatar-badge">
              <Icon d={GLYPHS.reddit} size={14} width={2} />
            </span>
          )}
        </div>
        <div className="ed-avatar-side">
          <p className="ed-label">Avatar</p>
          <p className="ed-hint">{hint}</p>
          <div className="ed-row">
            <button
              type="button"
              className="ed-btn is-mint"
              onClick={() => upload('avatar')}
            >
              <Icon d={GLYPHS.upload} size={15} width={2.6} />
              Upload
            </button>
            {!usingReddit && (
              <button
                type="button"
                className="ed-btn is-ghost"
                onClick={() => change({ avatar: '' })}
              >
                <Icon d={GLYPHS.reddit} size={15} width={2.2} />
                Use my Reddit avatar
              </button>
            )}
          </div>
        </div>
      </div>
      {usingReddit && (
        <p className="ed-info">
          <Icon d={GLYPHS.info} size={16} width={2.4} />
          <span>
            Reddit only shares avatars made in its avatar builder. If your
            Reddit picture is an uploaded PNG or photo, it comes through blank,
            so your card shows the first letter of your display name instead:{' '}
            <b>{initial}</b>. Upload the picture here to use it.
          </span>
        </p>
      )}
      <p className="ed-hint ed-guide">{GUIDE.avatar}</p>

      <div className="ed-card">
        <p className="ed-label">Banner</p>
        <div className={`ed-banner${draft.banner ? '' : ' is-empty'}`}>
          {draft.banner ? (
            <img src={draft.banner} alt="Your banner" />
          ) : (
            <span>No banner yet: your theme’s own art shows instead.</span>
          )}
        </div>
        <div className="ed-row">
          <button
            type="button"
            className="ed-btn is-mint"
            onClick={() => upload('banner')}
          >
            <Icon d={GLYPHS.upload} size={15} width={2.6} />
            {draft.banner ? 'Change' : 'Upload'}
          </button>
          {draft.banner && (
            <button
              type="button"
              className="ed-btn is-ghost"
              onClick={() => change({ banner: '' })}
            >
              <Icon d={GLYPHS.trash} size={15} width={2.2} />
              Remove
            </button>
          )}
        </div>
      </div>
      <p className="ed-hint ed-guide">{GUIDE.banner}</p>
      {problem && <Problem text={problem} />}
    </section>
  );
};
