import { useState, type ReactNode } from 'react';
import { initialOf, type Banner } from '../../shared/profile';
import { Icon } from './icons';
import { FACT_ICON, PATHS } from './paths';
import type { CardState, Entry, Fact, FactKind, Pager } from './useCard';
import type { SongState } from './useSong';

/** A Reddit avatar, shown whole with no frame. Its size comes from `className`. */
export const Snoo = ({
  src,
  className,
}: {
  src: string;
  className: string;
}) => (
  <img className={`snoo ${className}`} src={src} alt="" draggable={false} />
);

/**
 * An item's tags on one row. A tag that does not fit drops out of sight
 * whole, and one too long for the row ends in "…". The row's height comes
 * from `className`, and should match one tag.
 */
export const Tags = ({
  tags,
  className,
  tagClassName,
}: {
  tags: string[];
  className: string;
  tagClassName: string;
}) => (
  <div className={`tag-row ${className}`}>
    {tags.map((tag, i) => (
      <span key={`${i}-${tag}`} className={tagClassName}>
        {tag}
      </span>
    ))}
  </div>
);

/** The avatar picture, or the first letter of the name when there is none. */
export const Avatar = ({
  src,
  name,
  className,
}: {
  src: string;
  name: string;
  className: string;
}) =>
  src ? (
    <img className={className} src={src} alt="" draggable={false} />
  ) : (
    <span className={className} aria-hidden>
      {initialOf(name)}
    </span>
  );

/** Equalizer bars; `count` bars with staggered timing. */
export const Eq = ({
  run,
  className,
  count = 3,
}: {
  run: 'running' | 'paused';
  className: string;
  count?: number;
}) => (
  <span className={className} aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <span
        key={i}
        style={{ animationDelay: `${-i * 0.3}s`, animationPlayState: run }}
      />
    ))}
  </span>
);

/**
 * The song bar's mute button, next to play / pause. Hidden for songs with no
 * file. Themes colour it through `className`; Arcade passes pixel icons.
 */
export const MuteButton = ({
  song,
  className,
  size = 18,
  icon,
}: {
  song: SongState;
  className: string;
  size?: number;
  icon?: (muted: boolean) => ReactNode;
}) =>
  song.canMute ? (
    <button
      type="button"
      className={`mute ${className}`}
      aria-label="Mute music"
      aria-pressed={song.muted}
      onClick={song.toggleMute}
    >
      {icon ? (
        icon(song.muted)
      ) : (
        <Icon d={song.muted ? PATHS.muted : PATHS.sound} size={size} />
      )}
    </button>
  ) : null;

/**
 * An item's preview picture or GIF, shown whole and centred over a blurred,
 * enlarged copy of itself that fills the rest of its box.
 */
export const PreviewMedia = ({ src, name }: { src: string; name: string }) => (
  <div className="preview-media">
    <img
      className="preview-fill"
      src={src}
      alt=""
      aria-hidden
      draggable={false}
    />
    <img
      className="preview-pic"
      src={src}
      alt={`Preview of ${name}`}
      draggable={false}
    />
  </div>
);

/** The owner's banner (an image or animated GIF), covering its box. */
export const BannerMedia = ({
  banner,
  className,
}: {
  banner: Banner;
  className: string;
}) => <img className={className} src={banner.src} alt="" draggable={false} />;

/**
 * Pronouns, age and gender as badges; nothing when none are set. Each badge
 * has a `fact-<kind>` class for its colour, and an icon unless `icon` returns
 * null.
 */
export const Facts = ({
  facts,
  className,
  icon,
}: {
  facts: Fact[];
  className: string;
  icon?: (kind: FactKind) => ReactNode;
}) =>
  facts.length > 0 ? (
    <span className={className}>
      {facts.map((fact) => (
        <span
          key={fact.kind}
          className={`fact-${fact.kind}`}
          title={fact.value ? `${fact.title}: ${fact.value}` : fact.label}
          data-placeholder={fact.kind === 'placeholder' || undefined}
        >
          {icon ? (
            icon(fact.kind)
          ) : (
            <Icon d={FACT_ICON[fact.kind]} size={11} width={2.4} />
          )}
          <span>{fact.label}</span>
        </span>
      ))}
    </span>
  ) : null;

/**
 * The card's two sides, turning over around the vertical axis like a card
 * in the hand. The theme's `className` gives the card its fixed size, and
 * each side fills it. The side facing away can't be reached by keyboard or
 * screen reader. With no back (no apps, games or tools) the front stands
 * alone.
 */
export const FlipCard = ({
  flipped,
  front,
  back,
  className,
}: {
  flipped: boolean;
  front: ReactNode;
  back: ReactNode;
  className: string;
}) => (
  <div className={`flip ${className}`}>
    <div className={`flip-turn${flipped ? ' is-flipped' : ''}`}>
      <div className="flip-face" aria-hidden={flipped} inert={flipped}>
        {front}
      </div>
      {back !== null && (
        <div
          className="flip-face flip-back"
          aria-hidden={!flipped}
          inert={!flipped}
        >
          {back}
        </div>
      )}
    </div>
  </div>
);

/**
 * The small button that turns the card over. On the front it names what's
 * on the back ("Apps & games"); on the back it reads "Profile". Nothing when
 * the card has no back.
 */
export const FlipButton = ({
  card,
  side,
  className,
}: {
  card: CardState;
  side: 'front' | 'back';
  className: string;
}) =>
  card.canFlip ? (
    <button
      type="button"
      className={`flip-btn ${className}`}
      onClick={card.flip}
      aria-label={
        side === 'front'
          ? `Turn the card over: ${card.backLabel.toLowerCase()}`
          : 'Turn the card back over: profile'
      }
    >
      <Icon d={PATHS.flip} size={13} width={2.2} />
      <span>{side === 'front' ? card.backLabel : 'Profile'}</span>
    </button>
  ) : null;

/** Small ‹ 1 / 2 › arrows for a list outside the tabs; nothing for one page. */
export const MiniPager = ({
  pager,
  noun,
  className,
}: {
  pager: Pager<Entry>;
  noun: string;
  className: string;
}) =>
  pager.hasPager ? (
    <span className={`mini-pager ${className}`}>
      <button
        type="button"
        aria-label={`Previous ${noun}`}
        onClick={pager.prev}
        disabled={pager.atStart}
      >
        <Icon d={PATHS.left} size={14} width={2.4} />
      </button>
      <span>{pager.pageLabel}</span>
      <button
        type="button"
        aria-label={`Next ${noun}`}
        onClick={pager.next}
        disabled={pager.atEnd}
      >
        <Icon d={PATHS.right} size={14} width={2.4} />
      </button>
    </span>
  ) : null;

/**
 * A subreddit's own icon, round, filling its box (or sized by `className`).
 * Falls back to the theme's icon when the subreddit has none or the picture
 * won't load.
 */
export const CommunityIcon = ({
  src,
  fallback,
  className = '',
}: {
  src: string;
  fallback: ReactNode;
  className?: string;
}) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <>{fallback}</>;
  return (
    <img
      className={`sub-icon ${className}`}
      src={src}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
};
