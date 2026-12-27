import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  compactNumber,
  initialOf,
  joinedLabel,
  type Banner,
  type Trophy,
} from '../../shared/profile';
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
 * Age and gender as badges; nothing when neither is set. Each badge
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
 * in the hand. The theme's `className` gives the card its full size, and
 * each side fills it. The side facing away can't be reached by keyboard or
 * screen reader. With no back (no apps, games or tools) the front stands
 * alone, and with `fit` it's only as tall as what's on it.
 */
export const FlipCard = ({
  flipped,
  fit,
  front,
  back,
  className,
}: {
  flipped: boolean;
  fit: boolean;
  front: ReactNode;
  back: ReactNode;
  className: string;
}) => (
  <div className={`flip ${className}${fit ? ' is-fit' : ''}`}>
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

/**
 * The front's DM button: "DMs open" with a green dot when the owner is open to
 * DMs, "DMs closed" with a red one when not. It opens the DM popup.
 */
export const DmButton = ({
  card,
  className,
}: {
  card: CardState;
  className: string;
}) => (
  <button
    type="button"
    className={`dm-btn ${card.dm.open ? 'is-open' : 'is-closed'} ${className}`}
    aria-haspopup="dialog"
    onClick={card.dm.show}
  >
    <Icon d={card.dm.open ? PATHS.chat : PATHS.chatOff} size={14} width={2.2} />
    <span>{card.dm.open ? 'DMs open' : 'DMs closed'}</span>
    <i className="dm-dot" aria-hidden />
  </button>
);

/**
 * The popup the DM button opens, over the whole post: the owner's message
 * or a default, with "Send a DM" when they're open to DMs. A tap outside it,
 * its close button or Escape puts it away.
 */
export const DmPopup = ({
  card,
  className,
}: {
  card: CardState;
  className: string;
}) => (card.dm.showing ? <DmDialog card={card} className={className} /> : null);

/** Messages longer than this get the popup's roomier layout. */
const LONG_DM = 140;

type LinePages = { lines: number; line: number; pages: number };

/**
 * Splits a long message into pages of whole lines that fit the post, because
 * an inline post mustn't scroll. Measures again when the post or the text
 * changes size.
 */
const useLinePages = (long: boolean) => {
  const pop = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  const [fit, setFit] = useState<LinePages>({ lines: 0, line: 0, pages: 1 });
  useEffect(() => {
    const outer = pop.current;
    const inner = box.current;
    const shown = view.current;
    const words = text.current;
    if (!long || !outer || !inner || !shown || !words) return;
    const measure = () => {
      const pad = getComputedStyle(outer);
      // The room left for the text once the title and buttons are in.
      const room =
        outer.clientHeight -
        parseFloat(pad.paddingTop) -
        parseFloat(pad.paddingBottom) -
        (inner.offsetHeight - shown.offsetHeight);
      const line = parseFloat(getComputedStyle(words).lineHeight) || 20;
      const total = Math.round(words.offsetHeight / line);
      const lines = Math.max(1, Math.floor(room / line));
      const next =
        total <= lines
          ? { lines: 0, line, pages: 1 }
          : { lines, line, pages: Math.ceil(total / lines) };
      setFit((now) =>
        now.lines === next.lines &&
        now.line === next.line &&
        now.pages === next.pages
          ? now
          : next
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(words);
    return () => observer.disconnect();
  }, [long]);
  return { popRef: pop, boxRef: box, viewRef: view, textRef: text, fit };
};

const DmDialog = ({
  card,
  className,
}: {
  card: CardState;
  className: string;
}) => {
  const { dm } = card;
  const title = useId();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  const long = dm.text.length > LONG_DM || dm.text.includes('\n');
  const { popRef, boxRef, viewRef, textRef, fit } = useLinePages(long);
  // A new message, as the owner types in the editor, starts on page one.
  const [turn, setTurn] = useState({ text: dm.text, page: 0 });
  const paged = long && fit.pages > 1;
  const page =
    paged && turn.text === dm.text ? Math.min(turn.page, fit.pages - 1) : 0;
  const go = (to: number) => setTurn({ text: dm.text, page: to });
  return (
    <div className={`dm-pop ${className}`} onClick={dm.hide} ref={popRef}>
      <div
        className={`dm-pop-card${long ? ' is-long' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title}
        ref={boxRef}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') dm.hide();
        }}
      >
        <div className="dm-pop-head">
          <p className="dm-pop-title" id={title}>
            <Icon
              d={dm.open ? PATHS.chat : PATHS.chatOff}
              size={15}
              width={2.2}
            />
            {dm.open ? 'DMs open' : 'DMs closed'}
            <i
              className={`dm-dot ${dm.open ? 'is-open' : 'is-closed'}`}
              aria-hidden
            />
          </p>
          {/* Always there for a long message, so the text's room is the
              same with or without pages; hidden while it fits. */}
          {long && (
            <span
              className={`mini-pager dm-pop-pager${paged ? '' : ' is-idle'}`}
              aria-hidden={paged ? undefined : true}
            >
              <button
                type="button"
                aria-label="Previous page of the message"
                onClick={() => go(page - 1)}
                disabled={page === 0}
              >
                <Icon d={PATHS.left} size={14} width={2.4} />
              </button>
              <span>
                {page + 1} / {fit.pages}
              </span>
              <button
                type="button"
                aria-label="Next page of the message"
                onClick={() => go(page + 1)}
                disabled={page >= fit.pages - 1}
              >
                <Icon d={PATHS.right} size={14} width={2.4} />
              </button>
            </span>
          )}
        </div>
        <div
          className="dm-pop-view"
          ref={viewRef}
          style={paged ? { height: fit.lines * fit.line } : undefined}
        >
          <p
            className={`dm-pop-text${dm.own ? ' is-own' : ''}`}
            ref={textRef}
            style={
              paged
                ? { transform: `translateY(${-page * fit.lines * fit.line}px)` }
                : undefined
            }
          >
            {dm.text}
          </p>
        </div>
        <div className="dm-pop-actions">
          <button
            type="button"
            className="dm-pop-btn"
            onClick={dm.hide}
            ref={dm.open ? undefined : first}
          >
            {dm.open ? 'Not now' : 'Got it'}
          </button>
          {dm.open && (
            <button
              type="button"
              className="dm-pop-btn is-main"
              ref={first}
              onClick={() => {
                dm.hide();
                dm.send();
              }}
            >
              Send a DM
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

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

/** A trophy's own picture, or a trophy drawing if it won't load. */
const TrophyIcon = ({ trophy }: { trophy: Trophy }) => {
  const [broken, setBroken] = useState(false);
  return trophy.icon && !broken ? (
    <img
      className="stats-trophy"
      src={trophy.icon}
      alt={trophy.name}
      title={trophy.name}
      draggable={false}
      onError={() => setBroken(true)}
    />
  ) : (
    <span className="stats-trophy is-drawn" title={trophy.name}>
      <Icon d={PATHS.trophy} size={16} width={2} label={trophy.name} />
    </span>
  );
};

/**
 * The owner's Reddit account at a glance: when they joined, their karma and
 * their trophies. It goes where the communities would be, on a card with no
 * communities and either no links or no song (`showsRedditStats`), and
 * shows nothing otherwise, or when Reddit's stats aren't known.
 */
export const RedditStatsPanel = ({
  card,
  className,
  title,
  maxTrophies = 6,
}: {
  card: CardState;
  className: string;
  /** The panel's heading, in the theme's voice: "Redditor since". */
  title: string;
  maxTrophies?: number;
}) => {
  const { stats } = card;
  if (!stats) return null;
  const trophies = stats.trophies.slice(0, maxTrophies);
  const more = stats.trophies.length - trophies.length;
  return (
    <section className={`stats ${className}`} aria-label="On Reddit">
      <p className="stats-title">{title}</p>
      <p className="stats-since">
        <Icon d={PATHS.cake} size={18} width={2.2} />
        <span>{joinedLabel(stats.joined)}</span>
      </p>
      <div className="stats-karma">
        <span className="stats-num">
          <b>{compactNumber(stats.postKarma)}</b> post karma
        </span>
        <span className="stats-num">
          <b>{compactNumber(stats.commentKarma)}</b> comment karma
        </span>
      </div>
      {trophies.length > 0 && (
        <div className="stats-trophies" aria-label="Trophies">
          {trophies.map((trophy, index) => (
            <TrophyIcon key={`${index}-${trophy.name}`} trophy={trophy} />
          ))}
          {more > 0 && <span className="stats-more">+{more}</span>}
        </div>
      )}
    </section>
  );
};
