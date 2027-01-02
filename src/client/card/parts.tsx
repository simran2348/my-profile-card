import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  compactNumber,
  initialOf,
  joinedLabel,
  karmaClub,
  type Banner,
  type RedditBadge,
  type Trophy,
} from '../../shared/profile';
import { Icon, Shape } from './icons';
import { ENTRY_ICON, FACT_ICON, PATHS, REDDIT_MARK, SHAPES } from './paths';
import type {
  CardState,
  Entry,
  Fact,
  FactKind,
  FaceId,
  Pager,
  Tab,
} from './useCard';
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
 * The card, turning over around the vertical axis like a card in the hand,
 * always the same way round. It has two physical sides; each shows one of
 * the faces in `faces`, as `card.turn` says, so a third face goes on
 * whichever side is turned away. The theme's `className` gives the card its
 * size, and each side fills it. The side facing away can't be reached by
 * keyboard or screen reader.
 */
export const FlipCard = ({
  card,
  faces,
  className,
}: {
  card: CardState;
  faces: Record<FaceId, ReactNode>;
  className: string;
}) => {
  const { count, sides } = card.turn;
  const second = count % 2 === 1;
  return (
    <div className={`flip ${className}`}>
      <div
        className="flip-turn"
        style={{ transform: `rotateY(${count * 180}deg)` }}
      >
        <div
          className={`flip-face${second ? ' is-away' : ''}`}
          aria-hidden={second}
          inert={second}
        >
          {faces[sides[0]]}
        </div>
        <div
          className={`flip-face flip-back${second ? '' : ' is-away'}`}
          aria-hidden={!second}
          inert={!second}
        >
          {faces[sides[1]]}
        </div>
      </div>
    </div>
  );
};

/** Reddit's logo, filled with the theme's Reddit colour (`--reddit`). */
export const RedditMark = ({
  size = 14,
  className = '',
}: {
  size?: number;
  className?: string;
}) => (
  <svg
    className={`reddit-mark ${className}`}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    aria-hidden
  >
    <path d={REDDIT_MARK} fill="currentColor" />
  </svg>
);

/** The icon on the apps face's button: its first kind's. */
const STUFF_ICON: Record<Tab, string> = {
  projects: PATHS.app,
  played: PATHS.game,
};

/**
 * A button for each of the card's faces, along the bottom of every face:
 * the one showing is marked and named, the others are just their icon (with
 * their name for screen readers and on hover), so they fit beside the DM
 * button on the narrowest theme. A tap turns the card straight to that
 * face. Each button takes the theme's `className`, plus `is-current` on the
 * face showing or `is-icon` on the others.
 */
export const FaceButtons = ({
  card,
  face,
  className,
}: {
  card: CardState;
  /** The face the buttons are on. */
  face: FaceId;
  className: string;
}) => (
  <nav className="face-nav" aria-label="Card faces">
    {card.faces.map((target) => {
      const here = target === face;
      const label = card.faceLabel(target);
      return (
        <button
          key={target}
          type="button"
          className={`flip-btn is-to-${target} ${here ? 'is-current' : 'is-icon'} ${className}`}
          aria-current={here ? 'page' : undefined}
          aria-label={here ? `${label}, showing` : `Turn the card to ${label}`}
          title={here ? undefined : label}
          onClick={here ? undefined : () => card.goTo(target)}
        >
          {target === 'reddit' ? (
            <RedditMark size={14} />
          ) : (
            <Icon
              d={
                target === 'profile'
                  ? PATHS.user
                  : STUFF_ICON[card.tabs[0]?.id ?? 'projects']
              }
              size={13}
              width={2.2}
            />
          )}
          {here && <span>{label}</span>}
        </button>
      );
    })}
  </nav>
);

/**
 * The owner's hobbies as chips, or the sample one a new card shows. Nothing
 * when there are none. Two rows at most; a chip that doesn't fit is left out.
 */
export const Hobbies = ({
  card,
  className,
}: {
  card: CardState;
  className: string;
}) =>
  card.hobbies.length > 0 ? (
    <ul className={`hobbies ${className}`} aria-label="Hobbies">
      {card.hobbies.map((hobby, index) => (
        <li
          key={`${index}-${hobby.label}`}
          className={`hobby${hobby.placeholder ? ' is-placeholder' : ''}`}
        >
          <span className="hobby-text">{hobby.label}</span>
        </li>
      ))}
    </ul>
  ) : null;

/** How far a finger must move sideways to turn the gallery, in screen px. */
const SWIPE_PX = 36;

/**
 * The profile face's photo gallery: one photo at a time, shown whole over a
 * blurred copy of itself that fills the rest of the frame. Previous and next
 * buttons and a sideways swipe turn it, from the first photo to the last;
 * the button with no photo its way is disabled. A dot per photo shows where
 * it's at. Nothing when the gallery is off. It fills the room
 * left on the face, so its frame, buttons and dots come from `className`;
 * a theme can draw its own arrows.
 */
export const Gallery = ({
  card,
  className,
  arrows,
}: {
  card: CardState;
  className: string;
  /** The theme's own arrows, in place of chevrons. */
  arrows?: { prev: ReactNode; next: ReactNode };
}) => {
  const start = useRef<{ x: number; y: number } | null>(null);
  const gallery = card.gallery;
  if (!gallery) return null;
  const count = gallery.photos.length;
  const many = count > 1;
  return (
    <section
      className={`gallery ${className}`}
      aria-roledescription="carousel"
      aria-label="Photos"
      onPointerDown={(event) => {
        start.current = many ? { x: event.clientX, y: event.clientY } : null;
      }}
      onPointerUp={(event) => {
        const from = start.current;
        start.current = null;
        if (!from) return;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) gallery.next();
        else gallery.prev();
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
    >
      <div className="gallery-window">
        <div
          className="gallery-track"
          style={{ transform: `translateX(${-gallery.index * 100}%)` }}
        >
          {gallery.photos.map((src, index) => (
            <div
              key={`${index}-${src}`}
              className="gallery-slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`Photo ${index + 1} of ${count}`}
              aria-hidden={index !== gallery.index}
            >
              <img
                className="gallery-fill"
                src={src}
                alt=""
                draggable={false}
              />
              <img
                className="gallery-pic"
                src={src}
                alt={`Photo ${index + 1}`}
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>
      {many && (
        <>
          <button
            type="button"
            className="gallery-btn is-prev"
            aria-label="Previous photo"
            disabled={gallery.atStart}
            onClick={gallery.prev}
          >
            {arrows?.prev ?? <Icon d={PATHS.left} size={16} width={2.8} />}
          </button>
          <button
            type="button"
            className="gallery-btn is-next"
            aria-label="Next photo"
            disabled={gallery.atEnd}
            onClick={gallery.next}
          >
            {arrows?.next ?? <Icon d={PATHS.right} size={16} width={2.8} />}
          </button>
          <span className="gallery-dots" aria-hidden>
            {gallery.photos.map((src, index) => (
              <i
                key={`${index}-${src}`}
                className={index === gallery.index ? 'is-on' : undefined}
              />
            ))}
          </span>
          <span className="gallery-count" aria-live="polite">
            {gallery.label}
          </span>
        </>
      )}
    </section>
  );
};

/**
 * The communities the owner moderates, as tiles side by side: each a big
 * round icon over its name. A tap visits the community; a new card's sample
 * tile does nothing.
 */
/**
 * Five stars filled to `rating`, in half stars. Only a picture: the rating
 * is read out by whatever holds it.
 */
export const Stars = ({
  rating,
  className = '',
}: {
  rating: number;
  className?: string;
}) => (
  <span className={`stars ${className}`} aria-hidden>
    {[1, 2, 3, 4, 5].map((place) => (
      <span
        key={place}
        className={`star ${rating >= place ? 'is-full' : rating >= place - 0.5 ? 'is-half' : 'is-none'}`}
      >
        <svg className="star-off" viewBox="0 0 24 24">
          <path d={PATHS.star} />
        </svg>
        <svg className="star-on" viewBox="0 0 24 24">
          <path d={PATHS.star} />
        </svg>
      </span>
    ))}
  </span>
);

/**
 * The second face's open tab as tiles, two by two: a project's preview (or
 * its type's icon) with its name, type and button, which opens its
 * details; or a played game's cover (or a game icon) with its name and
 * stars. The grid keeps room for four, so one tile doesn't fill the face.
 * Each tile has its kind's `k-` class and its icon box the `tint-` one, for
 * the theme's colours; `tint` colours a project's icon box and button
 * instead.
 */
export const Tiles = ({
  card,
  className,
  tint,
}: {
  card: CardState;
  className: string;
  tint?: (entry: Entry) => string;
}) =>
  card.tab === 'played' ? (
    <ul className={`tiles is-played ${className}`} aria-label="Games played">
      {card.played.items.map((game) => (
        <li key={game.id}>
          <div className="tile">
            <TileCover src={game.cover}>
              <span className="tile-none" aria-hidden>
                <Icon d={PATHS.game} size={30} width={1.8} />
              </span>
            </TileCover>
            <span className="tile-name ellipsis">{game.name}</span>
            <span
              className="tile-rating"
              role="img"
              aria-label={game.ratingLabel}
            >
              <Stars rating={game.rating} />
              <span className="tile-score">{game.score}</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <ul className={`tiles is-projects ${className}`} aria-label="Projects">
      {card.rows.items.map((entry) => (
        <li key={entry.id}>
          <button
            type="button"
            className={`tile k-${entry.kind}`}
            onClick={() => card.openEntry(entry)}
          >
            <TileCover src={entry.preview}>
              <span
                className={`tile-none tile-kind tint-${entry.kind}`}
                style={tint ? { background: tint(entry) } : undefined}
                aria-hidden
              >
                <Icon d={ENTRY_ICON[entry.kind]} size={30} width={1.8} />
              </span>
            </TileCover>
            <span className="tile-name ellipsis">{entry.name}</span>
            <span className="tile-meta">
              <span className="tile-type ellipsis">{entry.kindLabel}</span>
              <span
                className={`tile-cta${entry.url ? '' : ' is-soon'}`}
                style={tint ? { color: tint(entry) } : undefined}
              >
                {entry.cta}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );

/** A tile's picture, whole over a blurred copy of itself, or `children`. */
const TileCover = ({ src, children }: { src: string; children: ReactNode }) => (
  <span className="tile-cover">
    {src ? (
      <>
        <img className="tile-fill" src={src} alt="" aria-hidden />
        <img className="tile-pic" src={src} alt="" />
      </>
    ) : (
      children
    )}
  </span>
);

export const CommunityTiles = ({
  card,
  className,
  fallback,
}: {
  card: CardState;
  className: string;
  /** The theme's icon, for a community with no icon of its own. */
  fallback: ReactNode;
}) => (
  <div className={`sub-tiles ${className}`}>
    {card.communities.items.map((entry) => (
      <button
        key={entry.id}
        type="button"
        className="sub-tile"
        disabled={entry.placeholder}
        data-placeholder={entry.placeholder || undefined}
        aria-label={entry.placeholder ? entry.name : `Visit ${entry.name}`}
        onClick={() => card.activate(entry)}
      >
        <span className="sub-tile-icon" aria-hidden>
          <CommunityIcon src={entry.icon} fallback={fallback} />
        </span>
        <span className="sub-tile-name">{entry.name}</span>
      </button>
    ))}
  </div>
);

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

type Pages = { lines: number; line: number; pages: number };

/** The height of one of the pieces a popup pages by: a line, or a row. */
type PageUnit<T extends HTMLElement> = (body: T) => number;

const lineHeight: PageUnit<HTMLElement> = (body) =>
  parseFloat(getComputedStyle(body).lineHeight) || 20;

const rowHeight: PageUnit<HTMLElement> = (body) => {
  const row = body.firstElementChild;
  return row instanceof HTMLElement ? row.offsetHeight : 0;
};

/**
 * Splits a popup's long content into pages of whole pieces (lines of text,
 * or rows of a list) that fit the post, because an inline post mustn't
 * scroll. Measures again when the post or the content changes size.
 */
const usePages = <T extends HTMLElement>(on: boolean, unit: PageUnit<T>) => {
  const pop = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const body = useRef<T>(null);
  const [fit, setFit] = useState<Pages>({ lines: 0, line: 0, pages: 1 });
  useEffect(() => {
    const outer = pop.current;
    const inner = box.current;
    const shown = view.current;
    const content = body.current;
    if (!on || !outer || !inner || !shown || !content) return;
    const measure = () => {
      const pad = getComputedStyle(outer);
      // The room left for the content once the title and buttons are in.
      const room =
        outer.clientHeight -
        parseFloat(pad.paddingTop) -
        parseFloat(pad.paddingBottom) -
        (inner.offsetHeight - shown.offsetHeight);
      const line = unit(content) || 20;
      const total = Math.round(content.offsetHeight / line);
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
    observer.observe(content);
    return () => observer.disconnect();
  }, [on, unit]);
  return { popRef: pop, boxRef: box, viewRef: view, bodyRef: body, fit };
};

/**
 * A popup over the whole post, shared by the DM, About and trophy popups: a
 * title, the content in pages of whole lines or rows when it's long (the
 * post mustn't scroll), and the caller's buttons. A tap outside it or
 * Escape closes it; the button marked `data-autofocus` gets the focus.
 */
const PagedDialog = <T extends HTMLElement>({
  className,
  onClose,
  heading,
  noun,
  long,
  unit,
  content,
  body,
  children,
}: {
  className: string;
  onClose: () => void;
  /** What goes in the title, icon included. */
  heading: ReactNode;
  /** What the page arrows turn, for their labels: "message". */
  noun: string;
  /** The content may need pages: the popup is roomier and keeps room for
   * the arrows. */
  long: boolean;
  /** What the pages are made of: lines of text, or rows. */
  unit: PageUnit<T>;
  /** Changes when the content does, so new content starts on page one. */
  content: string;
  /** The content, given the ref it's measured by and its page's offset. */
  body: (
    ref: RefObject<T | null>,
    style: CSSProperties | undefined
  ) => ReactNode;
  /** The buttons along the bottom. */
  children: ReactNode;
}) => {
  const title = useId();
  const { popRef, boxRef, viewRef, bodyRef, fit } = usePages(long, unit);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    boxRef.current
      ?.querySelector<HTMLButtonElement>('[data-autofocus]')
      ?.focus();
  }, [boxRef]);
  // Escape closes it wherever the focus is, even after it left the popup.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // New content, as the owner types in the editor, starts on page one.
  const [turn, setTurn] = useState({ content, page: 0 });
  const paged = long && fit.pages > 1;
  const page =
    paged && turn.content === content ? Math.min(turn.page, fit.pages - 1) : 0;
  const go = (to: number) => setTurn({ content, page: to });
  // On the first or last page one arrow turns off. If it had the focus, the
  // focus moves to the other arrow once the page has changed, so it stays in
  // the popup.
  const refocus = useRef<'prev' | 'next' | null>(null);
  useEffect(() => {
    const to = refocus.current;
    refocus.current = null;
    if (to === 'prev') prevRef.current?.focus();
    else if (to === 'next') nextRef.current?.focus();
  }, [page]);
  return (
    <div className={`dm-pop ${className}`} onClick={onClose} ref={popRef}>
      <div
        className={`dm-pop-card${long ? ' is-long' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title}
        ref={boxRef}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dm-pop-head">
          <p className="dm-pop-title" id={title}>
            {heading}
          </p>
          {/* Always there for long content, so its room is the same with or
              without pages; hidden while it fits. */}
          {long && (
            <span
              className={`mini-pager dm-pop-pager${paged ? '' : ' is-idle'}`}
              aria-hidden={paged ? undefined : true}
            >
              <button
                type="button"
                aria-label={`Previous page of the ${noun}`}
                ref={prevRef}
                onClick={() => {
                  go(page - 1);
                  if (page - 1 === 0) refocus.current = 'next';
                }}
                disabled={page === 0}
              >
                <Icon d={PATHS.left} size={14} width={2.4} />
              </button>
              <span>
                {page + 1} / {fit.pages}
              </span>
              <button
                type="button"
                aria-label={`Next page of the ${noun}`}
                ref={nextRef}
                onClick={() => {
                  go(page + 1);
                  if (page + 1 >= fit.pages - 1) refocus.current = 'prev';
                }}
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
          {body(
            bodyRef,
            paged
              ? { transform: `translateY(${-page * fit.lines * fit.line}px)` }
              : undefined
          )}
        </div>
        <div className="dm-pop-actions">{children}</div>
      </div>
    </div>
  );
};

/** A popup of text, in pages of whole lines when it's long. */
const TextDialog = ({
  className,
  onClose,
  heading,
  text,
  textClassName = '',
  noun,
  children,
}: {
  className: string;
  onClose: () => void;
  heading: ReactNode;
  text: string;
  textClassName?: string;
  noun: string;
  children: ReactNode;
}) => (
  <PagedDialog<HTMLParagraphElement>
    className={className}
    onClose={onClose}
    heading={heading}
    noun={noun}
    long={text.length > LONG_DM || text.includes('\n')}
    unit={lineHeight}
    content={text}
    body={(ref, style) => (
      <p className={`dm-pop-text ${textClassName}`} ref={ref} style={style}>
        {text}
      </p>
    )}
  >
    {children}
  </PagedDialog>
);

const DmDialog = ({
  card,
  className,
}: {
  card: CardState;
  className: string;
}) => {
  const { dm } = card;
  return (
    <TextDialog
      className={className}
      onClose={dm.hide}
      heading={
        <>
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
        </>
      }
      text={dm.text}
      textClassName={dm.own ? 'is-own' : ''}
      noun="message"
    >
      <button
        type="button"
        className="dm-pop-btn"
        onClick={dm.hide}
        data-autofocus={dm.open ? undefined : true}
      >
        {dm.open ? 'Not now' : 'Got it'}
      </button>
      {dm.open && (
        <button
          type="button"
          className="dm-pop-btn is-main"
          data-autofocus
          onClick={() => {
            dm.hide();
            dm.send();
          }}
        >
          Send a DM
        </button>
      )}
    </TextDialog>
  );
};

/**
 * The popup "Read more" opens: the whole About text, in pages with ‹ › when
 * it's longer than the post has room for. It takes the theme's DM popup look.
 */
export const AboutPopup = ({
  card,
  className,
}: {
  card: CardState;
  className: string;
}) =>
  card.about.showing ? (
    <TextDialog
      className={`is-about ${className}`}
      onClose={card.about.hide}
      heading={
        <>
          <Icon d={PATHS.user} size={15} width={2.2} />
          About me
        </>
      }
      text={card.about.text}
      noun="About text"
    >
      <button
        type="button"
        className="dm-pop-btn is-main"
        data-autofocus
        onClick={card.about.hide}
      >
        Close
      </button>
    </TextDialog>
  ) : null;

/** What ends About text that's cut short; it opens the rest. */
const READ_MORE = 'Read more';

/** Where the About text is cut to fit its lines, or null when it all fits. */
type AboutCut = { text: string; width: number; at: number | null };

/**
 * Finds how much of `text` fits in `lines` lines of `shown` followed by
 * "… Read more", measuring a hidden copy with the same classes and width,
 * so each theme's font and size count.
 */
const cutToLines = (shown: HTMLElement, text: string, lines: number) => {
  const style = getComputedStyle(shown);
  const line =
    parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.25;
  const most = line * lines + 1;
  const probe = shown.cloneNode(false);
  if (!(probe instanceof HTMLElement)) return null;
  probe.removeAttribute('id');
  probe.setAttribute('aria-hidden', 'true');
  Object.assign(probe.style, {
    position: 'absolute',
    visibility: 'hidden',
    pointerEvents: 'none',
    left: '0',
    top: '0',
    boxSizing: 'border-box',
    width: `${shown.offsetWidth}px`,
    height: 'auto',
    maxHeight: 'none',
    display: 'block',
    webkitLineClamp: 'unset',
  });
  shown.after(probe);
  const fits = (upTo: number | null) => {
    if (upTo === null) {
      probe.textContent = text;
    } else {
      const more = document.createElement('button');
      more.className = 'about-more';
      more.textContent = READ_MORE;
      probe.replaceChildren(
        document.createTextNode(`${chars.slice(0, upTo).join('').trimEnd()}… `),
        more
      );
    }
    return probe.offsetHeight <= most;
  };
  const chars = Array.from(text);
  let at: number | null = null;
  if (!fits(null)) {
    let low = 0;
    let high = chars.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (fits(mid)) low = mid;
      else high = mid - 1;
    }
    // End on a whole word when one is close by.
    const space = chars
      .slice(0, low)
      .join('')
      .search(/\s\S*$/);
    at = space > 0 && low - space < 18 ? space : low;
  }
  probe.remove();
  return at;
};

/**
 * The card's About text: three lines at most. Longer text is cut at a word
 * and ends in "… Read more", which opens all of it in a popup. It measures
 * again when the text, the width or the fonts change.
 */
export const AboutText = ({
  card,
  className = '',
  as: Tag = 'p',
  lines = 3,
}: {
  card: CardState;
  className?: string;
  as?: 'p' | 'span';
  lines?: number;
}) => {
  const { text } = card.about;
  const ref = useRef<HTMLElement | null>(null);
  const [cut, setCut] = useState<AboutCut>({ text, width: 0, at: null });
  // What was last measured, so a resize that changes nothing costs nothing.
  const measured = useRef({ text: '', width: 0 });
  useLayoutEffect(() => {
    const shown = ref.current;
    if (!shown) return;
    const measure = () => {
      const width = shown.offsetWidth;
      // A hidden face has no width; it's measured once it shows.
      if (width === 0) return;
      const last = measured.current;
      if (last.text === text && last.width === width) return;
      measured.current = { text, width };
      setCut({ text, width, at: cutToLines(shown, text, lines) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(shown);
    // Once the theme's fonts are in, the lines hold a different amount.
    const refit = () => {
      measured.current = { text: '', width: 0 };
      measure();
    };
    void document.fonts.ready.then(refit);
    document.fonts.addEventListener('loadingdone', refit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', refit);
    };
  }, [text, lines]);
  const at = cut.text === text ? cut.at : null;
  const chars = Array.from(text);
  return (
    <Tag
      className={`about-text ${className}`}
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
    >
      {at === null ? (
        text
      ) : (
        <>
          {`${chars.slice(0, at).join('').trimEnd()}… `}
          <button
            type="button"
            className="about-more"
            aria-haspopup="dialog"
            onClick={card.about.show}
          >
            {READ_MORE}
          </button>
        </>
      )}
    </Tag>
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

/**
 * A trophy's own picture, or a trophy drawing if it won't load. Its name is
 * said by what it sits in, so the picture itself is silent.
 */
const TrophyIcon = ({
  trophy,
  className,
}: {
  trophy: Trophy;
  className: string;
}) => {
  const [broken, setBroken] = useState(false);
  return trophy.icon && !broken ? (
    <img
      className={className}
      src={trophy.icon}
      alt=""
      title={trophy.name}
      draggable={false}
      onError={() => setBroken(true)}
    />
  ) : (
    <span className={`${className} is-drawn`} title={trophy.name} aria-hidden>
      <Icon d={PATHS.trophy} size={16} width={2} />
    </span>
  );
};

/**
 * A slice of cake: sponge, cream, pink icing and a cherry. Its colours come
 * from --cake-* variables, so a theme can tint it.
 */
export const CakeSlice = ({ size = 22 }: { size?: number }) => (
  <svg
    className="cake-slice"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    aria-hidden
  >
    <path className="cake-side" d="M2.6 11.2 21.4 8.6v9.3L2.6 20.2z" />
    <path className="cake-cream" d="M2.6 15 21.4 12.6v2.1L2.6 17.1z" />
    <path
      className="cake-icing"
      d="M2.6 11.2 14.6 5.2l6.8 3.4L2.6 11.2zM2.6 11.2l18.8-2.6v1.6c-1.2.5-2 .1-3 .6-1 .5-1.8-.2-3 .3-1.1.5-1.9-.1-3.1.4-1.1.4-1.9-.1-3 .3-1.2.5-2-.1-3.2.4-1.1.4-1.8-.2-3.5.6z"
    />
    <circle className="cake-cherry" cx="14.6" cy="4.6" r="2.3" />
    <path className="cake-stem" d="M14.9 2.4c.4-1 1.2-1.6 2.3-1.8" />
    <circle className="cake-shine" cx="13.8" cy="3.9" r=".6" />
  </svg>
);

/** Each account badge's icon, word and what it means, for its title. */
const BADGE_LOOK: Record<
  RedditBadge,
  { icon: string; label: string; title: string }
> = {
  admin: { icon: PATHS.admin, label: 'Admin', title: 'Works at Reddit' },
  moderator: {
    icon: PATHS.shield,
    label: 'Mod',
    title: 'Moderates a community',
  },
  premium: { icon: PATHS.gem, label: 'Premium', title: 'Has Reddit Premium' },
  verified: {
    icon: PATHS.verified,
    label: 'Verified',
    title: 'Verified email',
  },
};

/**
 * What the cake pill by the joined date says: how far off the next cake day
 * is ("in 42 days", "tomorrow"), or on the day, how many years it marks.
 */
const cakePill = (card: CardState): { text: string; title: string } | null => {
  if (card.cakeDay) {
    return card.accountAge
      ? { text: `${card.accountAge} today`, title: 'Cake day' }
      : null;
  }
  const days = card.daysToCakeDay;
  if (days === null || days <= 0) return null;
  const text = days === 1 ? 'tomorrow' : `in ${days} days`;
  return { text, title: `Next cake day ${text}` };
};

/**
 * The owner's Reddit account at a glance, on the card's Reddit face: when
 * they joined and how long ago, the days to their next cake day (or, on the
 * day, that it's today), Reddit's badges for the account and its karma
 * club, their karma split into post and comment, and their trophies, which
 * open the trophy case. Each piece Reddit doesn't send is left out; the
 * whole panel is when there are no stats.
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
  const total = stats.postKarma + stats.commentKarma;
  const club = karmaClub(total);
  // The bar splits what's above zero: comment karma can dip below it. With
  // none at all it's an empty track.
  const post = Math.max(0, stats.postKarma);
  const comment = Math.max(0, stats.commentKarma);
  const shared = post + comment;
  const pill = cakePill(card);
  const count = stats.trophies.length;
  return (
    <section
      className={`stats ${className}${card.cakeDay ? ' is-cake-day' : ''}`}
      aria-label="On Reddit"
    >
      {/* The heading, with the account's age at its far end, or on the
          owner's cake day a label saying so; either way on one line. */}
      <div className="stats-head">
        <p className="stats-title">{title}</p>
        {card.cakeDay ? (
          <p className="stats-cake-day">
            <Shape d={SHAPES.sparkle} size={11} color="currentColor" />
            It’s my cake day!
            <Shape d={SHAPES.sparkle} size={11} color="currentColor" />
          </p>
        ) : (
          card.accountAge && (
            <p className="stats-title stats-age" title="Account age">
              {card.accountAge}
            </p>
          )
        )}
      </div>
      <p className="stats-since">
        <CakeSlice />
        <span className="stats-date">{joinedLabel(stats.joined)}</span>
        {pill && (
          <span className="stats-countdown" title={pill.title}>
            <Icon d={PATHS.cake} size={12} width={2.4} label="Cake day" />
            {pill.text}
          </span>
        )}
      </p>
      {(club || stats.badges.length > 0) && (
        // One line: a badge that doesn't fit wraps out of sight whole.
        <ul className="stats-badges" aria-label="Account">
          {club && (
            <li
              className="stats-badge is-club"
              title={`${compactNumber(total)} karma`}
            >
              <Icon d={PATHS.upvote} size={11} width={2.4} />
              {club}
            </li>
          )}
          {stats.badges.map((badge) => (
            <li
              key={badge}
              className={`stats-badge is-${badge}`}
              title={BADGE_LOOK[badge].title}
            >
              <Icon d={BADGE_LOOK[badge].icon} size={11} width={2.4} />
              {BADGE_LOOK[badge].label}
            </li>
          ))}
        </ul>
      )}
      <div className="stats-karma">
        <p className="stats-karma-head">
          <span className="stats-total">
            <b>{compactNumber(total)}</b> karma
          </span>
          <span className="stats-split">
            <span className="is-post">
              <b>{compactNumber(stats.postKarma)}</b> post
            </span>
            <span className="is-comment">
              <b>{compactNumber(stats.commentKarma)}</b> comment
            </span>
          </span>
        </p>
        <span className="stats-bar" aria-hidden>
          {shared > 0 && (
            <>
              <i className="is-post" style={{ flexGrow: post }} />
              <i className="is-comment" style={{ flexGrow: comment }} />
            </>
          )}
        </span>
      </div>
      {count > 0 && (
        <button
          type="button"
          className="stats-trophies"
          aria-haspopup="dialog"
          aria-label={`Trophy case, ${count} ${count === 1 ? 'trophy' : 'trophies'}`}
          onClick={card.trophyCase.show}
        >
          {trophies.map((trophy, index) => (
            <TrophyIcon
              key={`${index}-${trophy.name}`}
              trophy={trophy}
              className="stats-trophy"
            />
          ))}
          {more > 0 && <span className="stats-more">+{more}</span>}
          <Icon
            d={PATHS.right}
            size={16}
            width={2.6}
            className="stats-trophies-go"
          />
        </button>
      )}
    </section>
  );
};

/**
 * The trophy case the trophies on the Reddit face open: every trophy with
 * its picture, name, Reddit's line about it and when it was given, in pages
 * of whole rows. It takes the theme's DM popup look.
 */
export const TrophyCase = ({
  card,
  className,
}: {
  card: CardState;
  className: string;
}) => {
  const trophies = card.stats?.trophies ?? [];
  if (!card.trophyCase.showing || trophies.length === 0) return null;
  return (
    <PagedDialog<HTMLUListElement>
      className={`is-trophies ${className}`}
      onClose={card.trophyCase.hide}
      heading={
        <>
          <Icon d={PATHS.trophy} size={15} width={2.2} />
          Trophy case
          <span className="trophy-count">{trophies.length}</span>
        </>
      }
      noun="trophy case"
      long
      unit={rowHeight}
      content={trophies.map((trophy) => trophy.name).join('\n')}
      body={(ref, style) => (
        <ul className="trophy-list" ref={ref} style={style}>
          {trophies.map((trophy, index) => {
            const note = [
              trophy.description,
              trophy.granted ? joinedLabel(trophy.granted) : '',
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <li key={`${index}-${trophy.name}`} className="trophy-row">
                <TrophyIcon trophy={trophy} className="trophy-row-icon" />
                <span className="trophy-row-text">
                  <b>{trophy.name}</b>
                  {note && <span>{note}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    >
      <button
        type="button"
        className="dm-pop-btn is-main"
        data-autofocus
        onClick={card.trophyCase.hide}
      >
        Close
      </button>
    </PagedDialog>
  );
};
