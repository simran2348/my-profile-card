import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { shownProfile, type Profile } from '../../shared/profile';
import { Icon } from '../card/icons';
import { PATHS } from '../card/paths';
import type { Theme } from '../prepare';
import { HEIGHT } from '../board';
import { Segmented } from './controls';
import { GLYPHS } from './glyphs';

export type Side = 'front' | 'back';
export type Device = 'phone' | 'desktop';

/**
 * The board's width in design pixels on each kind of screen: a phone gets
 * the phone layout, as visitors on phones see it.
 */
const BOARD_WIDTH: Record<Device, number> = { phone: 380, desktop: 720 };
/** Room between two boards. */
const GAP = 14;
/** A Front / Back label under a board: 24 px tall, 4 px below it. */
const LABEL = 28;
/** Room kept under the card for the Front / Back and Phone / Desktop switches. */
const SWITCHES = 50;

type Fit = { width: number; scale: number; mobile: boolean };

/** A board of `width` design pixels, as big as fits in w × h, never larger than life. */
const fit = (w: number, h: number, width: number): Fit => ({
  width,
  scale: Math.max(0.05, Math.min(1, h / HEIGHT, w / width)),
  mobile: width < 560,
});

/**
 * Two boards side by side or one above the other, whichever shows them
 * bigger; `stack` always puts them one above the other.
 */
const fitPair = (w: number, h: number, width: number, stack: boolean) => {
  const row = fit((w - GAP) / 2, h - LABEL, width);
  const column = fit(w, (h - GAP) / 2 - LABEL, width);
  return !stack && row.scale >= column.scale
    ? { board: row, direction: 'row' as const }
    : { board: column, direction: 'column' as const };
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

const NoBack = ({ at }: { at: Fit }) => (
  <div
    className="pv-slot pv-empty"
    style={{ width: at.width * at.scale, height: HEIGHT * at.scale }}
  >
    <Icon d={PATHS.flip} size={26} />
    <p>No back yet</p>
    <span>Add an app, game or tool and your card gets a flip side.</span>
  </div>
);

const noop = () => undefined;

type PreviewProps = {
  profile: Profile;
  Theme: Theme | null;
  /** A new theme is still loading; the last one shows until it's in. */
  loading: boolean;
  /** Both sides at once (while picking a theme), or one card to play with. */
  both: boolean;
  side: Side;
  onSide: (side: Side) => void;
  device: Device;
  onDevice: (device: Device) => void;
  /** The app, game or tool being edited, shown open on the back. */
  focus: string | null;
  /** The DM popup shows open on the front, while its tab is open. */
  dm: boolean;
};

/**
 * The card as it will look, updated as the owner types. While a theme is
 * being picked it shows the front and back together; otherwise one card
 * that the Front / Back switch turns over.
 */
export const Preview = ({
  profile,
  Theme,
  loading,
  both,
  side,
  onSide,
  device,
  onDevice,
  focus,
  dm,
}: PreviewProps) => {
  const { ref, w, h } = useSize();
  const wide = useWide();
  // Parts still waiting to be filled in show their sample text.
  const shown = shownProfile(profile);
  const [phone] = useState(phoneRoom);
  // Wide desktop cards always stack, the front above the back.
  const stack = device === 'desktop';
  // The cards are only as tall as they need, up to the column's height
  // beside the form, or what the screen has room for above it.
  const pairRoom = w <= PHONE_WIDTH ? Number.POSITIVE_INFINITY : phone.pair;
  const room = wide ? h - SWITCHES : both && stack ? pairRoom : phone.one;
  const canFlip = profile.items.length > 0;
  const ready = Theme !== null && w > 0 && room > 0;

  let body: ReactNode = null;
  let used = Number.isFinite(room) ? room : phone.one;
  if (ready && both) {
    const { board, direction } = fitPair(w, room, BOARD_WIDTH[device], stack);
    const tall = HEIGHT * board.scale + LABEL;
    used = direction === 'row' ? tall : tall * 2 + GAP;
    body = (
      <div className={`pv-pair is-${direction}`}>
        <figure className="pv-side">
          <Board at={board}>
            <Theme
              key="front"
              profile={shown}
              mobile={board.mobile}
              control={{ side: 'front', onFlip: noop }}
            />
          </Board>
          <figcaption className="pv-tag">Front</figcaption>
        </figure>
        <figure className="pv-side">
          {canFlip ? (
            <Board at={board}>
              <Theme
                key="back"
                profile={shown}
                mobile={board.mobile}
                control={{ side: 'back', onFlip: noop }}
              />
            </Board>
          ) : (
            <NoBack at={board} />
          )}
          <figcaption className="pv-tag is-back">Back</figcaption>
        </figure>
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
          control={{ side: canFlip ? side : 'front', onFlip: noop, focus, dm }}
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
        {!both && (
          <Segmented
            label="Card side"
            value={canFlip ? side : 'front'}
            onChange={onSide}
            choices={[
              { value: 'front', label: 'Front' },
              { value: 'back', label: 'Back', disabled: !canFlip },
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
