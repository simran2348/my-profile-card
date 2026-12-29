import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { shownProfile, type Profile } from '../../shared/profile';
import { Icon } from '../card/icons';
import type { Theme } from '../prepare';
import { HEIGHT } from '../board';
import { cardFaces, type FaceId, type Tab } from '../card/useCard';
import { Segmented } from './controls';
import { GLYPHS } from './glyphs';

export type Device = 'phone' | 'desktop';

/**
 * The board's width in design pixels on each kind of screen: a phone gets
 * the phone layout, as visitors on phones see it.
 */
const BOARD_WIDTH: Record<Device, number> = { phone: 380, desktop: 720 };
/** Room between two boards. */
const GAP = 14;
/** A face's label under a board: 24 px tall, 4 px below it. */
const LABEL = 28;
/** Room kept under the card for the face and Phone / Desktop switches. */
const SWITCHES = 50;

type Fit = { width: number; scale: number; mobile: boolean };

/** A board of `width` design pixels, as big as fits in w × h, never larger than life. */
const fit = (w: number, h: number, width: number): Fit => ({
  width,
  scale: Math.max(0.05, Math.min(1, h / HEIGHT, w / width)),
  mobile: width < 560,
});

type Group = { board: Fit; columns: number; rows: number };

/** `count` boards in `columns` columns, as big as fits in w × h. */
const fitGroup = (
  w: number,
  h: number,
  width: number,
  count: number,
  columns: number
): Group => {
  const rows = Math.ceil(count / columns);
  return {
    board: fit(
      (w - GAP * (columns - 1)) / columns,
      (h - GAP * (rows - 1)) / rows - LABEL,
      width
    ),
    columns,
    rows,
  };
};

/**
 * Every face of the card at once, laid out to show them biggest. Phone cards
 * go side by side and desktop cards one above the other, in the order the
 * card turns through them. Two columns (the last card centred under the
 * others) are tried when there are three faces, and a phone-card column only
 * when the height is limited; either has to show the cards clearly bigger.
 */
const fitFaces = (
  w: number,
  h: number,
  width: number,
  count: number,
  device: Device
): Group => {
  const limited = Number.isFinite(h);
  const tries = [device === 'phone' ? count : 1];
  if (device === 'phone' && limited) tries.push(1);
  if (count > 2 && (device === 'phone' || limited)) tries.push(2);
  let best = fitGroup(w, h, width, count, tries[0] ?? 1);
  for (const columns of tries.slice(1)) {
    const next = fitGroup(w, h, width, count, columns);
    if (next.board.scale > best.board.scale * 1.1) best = next;
  }
  return best;
};

/** Wide screens put the preview beside the form, filling its column. */
const WIDE = '(min-width: 880px)';
const useWide = () =>
  useSyncExternalStore(
    (change) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener('change', change);
      return () => query.removeEventListener('change', change);
    },
    () => window.matchMedia(WIDE).matches
  );

/** A preview at most this wide is a phone's: stacked cards fill its width. */
const PHONE_WIDTH = 480;
/** The header and the preview's padding, above and below the cards. */
const PHONE_TOP = 84;

/**
 * The tallest the preview gets when it sits above the form. One card stays
 * under half the screen, so the form shows below it. Two stacked cards fill
 * a phone's width; in a wider window they fit the first screen instead. Read
 * once, so the keyboard opening doesn't resize it.
 */
const phoneRoom = () => {
  const screen = window.innerHeight;
  return {
    one: Math.round(Math.min(420, Math.max(240, screen * 0.46))),
    pair: Math.round(Math.max(240, screen - PHONE_TOP)),
  };
};

const useSize = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize({ w: Math.floor(width), h: Math.floor(height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
};

/**
 * A board sized into its slot, drawn as the post would show it. Zoom (not a
 * scale transform) lays it out at its final size, so text stays sharp. It's
 * only to look at: taps on it do nothing.
 */
const Board = ({ at, children }: { at: Fit; children: ReactNode }) => (
  <div
    className="pv-slot"
    style={{ width: at.width * at.scale, height: HEIGHT * at.scale }}
    inert
  >
    <div
      className="pv-board"
      style={{ width: at.width, height: HEIGHT, zoom: at.scale }}
    >
      {children}
    </div>
  </div>
);

const noop = () => undefined;

type PreviewProps = {
  profile: Profile;
  Theme: Theme | null;
  /** A new theme is still loading; the last one shows until it's in. */
  loading: boolean;
  /** Every face at once (while picking a theme), or one card to play with. */
  all: boolean;
  face: FaceId;
  onFace: (face: FaceId) => void;
  device: Device;
  onDevice: (device: Device) => void;
  /** The project or played game being edited, shown on the second face. */
  focus: string | null;
  /** The DM popup shows open on the profile face, while its tab is open. */
  dm: boolean;
  /** The gallery photo to show, while the gallery tab is open. */
  photo: number | null;
  /** The second face's tab to show, while Projects or Played is open. */
  tab: Tab | null;
};

/**
 * The card as it will look, updated as the owner types. While a theme is
 * being picked it shows every face together; otherwise one card that the
 * face switch turns.
 */
export const Preview = ({
  profile,
  Theme,
  loading,
  all,
  face,
  onFace,
  device,
  onDevice,
  focus,
  dm,
  photo,
  tab,
}: PreviewProps) => {
  const { ref, w, h } = useSize();
  const wide = useWide();
  // Parts still waiting to be filled in show their sample text.
  const shown = shownProfile(profile);
  const [phone] = useState(phoneRoom);
  const faces = cardFaces(profile);
  // A face the card no longer has (everything on it was removed) shows the
  // profile.
  const shownFace = faces.some((entry) => entry.face === face)
    ? face
    : 'profile';
  // The cards are only as tall as they need, up to the column's height
  // beside the form, or what the screen has room for above it. Stacked
  // desktop cards, or three phone cards, fill a phone's width.
  const groupRoom = w <= PHONE_WIDTH ? Number.POSITIVE_INFINITY : phone.pair;
  const tallGroup = device === 'desktop' || faces.length > 2;
  const room = wide ? h - SWITCHES : all && tallGroup ? groupRoom : phone.one;
  const ready = Theme !== null && w > 0 && room > 0;

  let body: ReactNode = null;
  let used = Number.isFinite(room) ? room : phone.one;
  if (ready && all) {
    const { board, columns, rows } = fitFaces(
      w,
      room,
      BOARD_WIDTH[device],
      faces.length,
      device
    );
    const slot = board.width * board.scale;
    used = rows * (HEIGHT * board.scale + LABEL) + (rows - 1) * GAP;
    body = (
      <div
        className="pv-faces"
        style={{ width: Math.ceil(columns * slot + (columns - 1) * GAP) }}
      >
        {faces.map((entry) => (
          <figure key={entry.face} className="pv-side">
            <Board at={board}>
              <Theme
                profile={shown}
                mobile={board.mobile}
                control={{ face: entry.face, onFlip: noop }}
              />
            </Board>
            <figcaption className={`pv-tag is-${entry.face}`}>
              {entry.face === 'reddit' && (
                <Icon d={GLYPHS.reddit} size={13} width={2.2} />
              )}
              {entry.label}
            </figcaption>
          </figure>
        ))}
      </div>
    );
  } else if (ready) {
    const board = fit(w, room, BOARD_WIDTH[device]);
    used = HEIGHT * board.scale;
    body = (
      <Board at={board}>
        <Theme
          key="single"
          profile={shown}
          mobile={board.mobile}
          control={{ face: shownFace, onFlip: noop, focus, dm, photo, tab }}
        />
      </Board>
    );
  }

  return (
    <div className="pv" ref={ref}>
      <div className="pv-room" style={{ height: Math.ceil(used) }}>
        {body}
        {(loading || !Theme) && (
          <div className="pv-loading" role="status">
            <span className="pv-spinner" aria-hidden />
            Trying it on…
          </div>
        )}
      </div>
      <div className="pv-switch">
        {!all && (
          <Segmented
            label="Card face"
            value={shownFace}
            onChange={onFace}
            choices={[
              { value: 'profile', label: 'Profile' },
              {
                value: 'stuff',
                label:
                  faces.find((entry) => entry.face === 'stuff')?.label ??
                  'Apps & more',
                disabled: !faces.some((entry) => entry.face === 'stuff'),
              },
              { value: 'reddit', label: 'Reddit' },
            ]}
          />
        )}
        <Segmented
          label="Screen"
          value={device}
          onChange={onDevice}
          choices={[
            {
              value: 'phone',
              label: 'Phone',
              icon: <Icon d={GLYPHS.phone} size={14} width={2.2} />,
            },
            {
              value: 'desktop',
              label: 'Desktop',
              icon: <Icon d={GLYPHS.desktop} size={14} width={2.2} />,
            },
          ]}
        />
      </div>
    </div>
  );
};
