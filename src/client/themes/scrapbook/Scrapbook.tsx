import '@fontsource/caveat/latin-700.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import type { CSSProperties, ReactNode } from 'react';
import './scrapbook.css';
import { Icon, PlayPause, SocialIcon } from '../../card/icons';
import { ENTRY_ICON, PATHS, SHAPES } from '../../card/paths';
import type { Profile } from '../../../shared/profile';
import {
  Avatar,
  BannerMedia,
  CommunityTiles,
  Facts,
  DmButton,
  DmPopup,
  FaceButtons,
  FlipCard,
  Gallery,
  Hobbies,
  MiniPager,
  MuteButton,
  PreviewMedia,
  RedditMark,
  RedditStatsPanel,
  Tags,
} from '../../card/parts';
import { progressClass, progressStyle } from '../../card/style';
import {
  profileFacts,
  useCard,
  type CardState,
  type Entry,
  type FaceId,
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

const STAR =
  'M12 2l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17l-6 3.3 1.3-6.7-5-4.6 6.8-.8z';
const BOLT = 'M13 2L4 14h7l-1 8 9-12h-7z';

type Sticker = {
  d: string;
  color: string;
  size: number;
  /** Seconds per wobble, and how far into it the sticker starts. */
  duration: number;
  delay: number;
};
/** A phone's stickers, at a spot on the post: % across, px down. */
type PhoneSticker = Sticker & { x: number; y: number };
/**
 * A bigger screen's stickers, beside the card so they fit any post width:
 * which side, px out from the card's edge and px down from its top.
 */
type SideSticker = Sticker & { side: 'left' | 'right'; gap: number; y: number };

const PHONE_STICKERS: PhoneSticker[] = [
  {
    d: STAR,
    color: '#ffd23f',
    x: 84,
    y: 14,
    size: 34,
    duration: 3.2,
    delay: 0,
  },
  // Both bottom stickers sit on the left corner, clear of the flip button
  // on the right.
  {
    d: SHAPES.heart,
    color: '#ff6b6b',
    x: 2,
    y: 470,
    size: 30,
    duration: 2.6,
    delay: -1,
  },
  {
    d: BOLT,
    color: '#3a86ff',
    x: 12,
    y: 482,
    size: 24,
    duration: 3,
    delay: -0.5,
  },
];
// The left ones start below the "that's me!" doodle. The right ones stay
// within 52px of the card, the room the narrowest posts that show them have.
const SIDE_STICKERS: SideSticker[] = [
  {
    d: SHAPES.heart,
    color: '#bdb2ff',
    side: 'left',
    gap: 48,
    y: 168,
    size: 26,
    duration: 3.4,
    delay: -2,
  },
  {
    d: STAR,
    color: '#ffd23f',
    side: 'left',
    gap: 24,
    y: 286,
    size: 40,
    duration: 3.2,
    delay: 0,
  },
  {
    d: SHAPES.heart,
    color: '#ff6b6b',
    side: 'left',
    gap: 54,
    y: 400,
    size: 34,
    duration: 2.6,
    delay: -1,
  },
  {
    d: BOLT,
    color: '#3a86ff',
    side: 'right',
    gap: 14,
    y: 74,
    size: 38,
    duration: 3,
    delay: -0.5,
  },
  {
    d: SHAPES.sparkle,
    color: '#ff9ecb',
    side: 'right',
    gap: 10,
    y: 312,
    size: 40,
    duration: 3.6,
    delay: -1.5,
  },
  {
    d: STAR,
    color: '#caffbf',
    side: 'right',
    gap: 24,
    y: 424,
    size: 28,
    duration: 2.8,
    delay: -0.8,
  },
];

/**
 * Paper confetti drifting down over the post: % across, width, height,
 * colour, seconds to fall, and how far into its fall it starts.
 */
const CONFETTI: ReadonlyArray<
  readonly [number, number, number, string, number, number, boolean]
> = [
  [6, 8, 12, '#ffd6a5', 13, 0, false],
  [18, 7, 7, '#9bf6ff', 11, -4, true],
  [31, 6, 10, '#ff9ecb', 15, -9, false],
  [44, 8, 8, '#caffbf', 12, -2, true],
  [57, 6, 11, '#bdb2ff', 14, -7, false],
  [69, 9, 6, '#ffd23f', 10, -5, false],
  [81, 7, 7, '#ff6b6b', 13, -11, true],
  [93, 6, 10, '#3a86ff', 16, -3, false],
  [25, 7, 9, '#ffd23f', 17, -13, false],
  [75, 8, 8, '#9bf6ff', 15, -1, true],
];

const StickerShape = ({
  entry,
  className,
  style,
}: {
  entry: Sticker;
  className: string;
  style: CSSProperties;
}) => (
  <svg
    className={className}
    width={entry.size}
    height={entry.size}
    viewBox="0 0 24 24"
    style={{
      ...style,
      animationDuration: `${entry.duration}s`,
      animationDelay: `${entry.delay}s`,
    }}
  >
    <path
      d={entry.d}
      fill={entry.color}
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinejoin="round"
      paintOrder="stroke"
    />
  </svg>
);

const Reel = ({ cx, run }: { cx: number; run: 'running' | 'paused' }) => (
  <g className="sb-reel" style={{ animationPlayState: run }}>
    <circle cx={cx} cy="28.5" r="4.5" fill="#fffdf7" />
    <path
      d={`M${cx} 24.5v8M${cx - 4} 28.5h8`}
      stroke="#2b2a33"
      strokeWidth="1.2"
    />
  </g>
);

const Song = ({ song }: { song: SongState }) => (
  <div
    className={song.playing ? 'sb-song' : 'sb-song song-tap'}
    onClick={song.tapBar}
  >
    <svg
      width="64"
      height="40"
      viewBox="0 0 64 40"
      className="sb-tape"
      aria-hidden
    >
      <rect
        x="1"
        y="1"
        width="62"
        height="38"
        rx="5"
        fill="#3a86ff"
        stroke="#2b2a33"
        strokeWidth="1.5"
      />
      <rect x="7" y="5" width="50" height="14" rx="2" fill="#fffdf7" />
      <path d="M11 10h30M11 14h20" stroke="#ff6b6b" strokeWidth="1.5" />
      <rect x="15" y="22" width="34" height="13" rx="6.5" fill="#2b2a33" />
      <Reel cx={24} run={song.run} />
      <Reel cx={40} run={song.run} />
    </svg>
    <div className="sb-song-text">
      <div className="sb-song-title ellipsis">{song.title}</div>
      <div className="sb-song-artist ellipsis">
        {song.artist}
        {!song.hint && (
          <>
            {song.artist && ' · '}
            <span className="sb-note" style={{ animationPlayState: song.run }}>
              {song.playing ? 'now playing' : 'paused'}
            </span>
          </>
        )}
      </div>
      {song.hint ? (
        <div className="song-hint sb-hint">{song.hint}</div>
      ) : (
        <div className="sb-prog" aria-hidden>
          <div
            className={progressClass(song, '')}
            style={progressStyle(song)}
          />
        </div>
      )}
    </div>
    <MuteButton song={song} className="sb-mute" />
    <button className="sb-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} size={13} color="#2b2a33" />
      </span>
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => (
  <>
    <div className="sb-tabs" role="tablist">
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className={`sb-tab f-${tab.id}`}
          role="tab"
          aria-selected={tab.active}
          onClick={tab.select}
        >
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
    <div className={`sb-folder f-${card.tab}`}>
      {card.rows.items.map((entry) => (
        <button
          key={entry.id}
          className="sb-row"
          onClick={() => card.openEntry(entry)}
        >
          <span className={`sb-row-icon k-${entry.kind}`} aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} size={14} width={2.4} />
          </span>
          <span className="sb-row-text">
            <span className="sb-row-name ellipsis">{entry.name}</span>
            <span className="sb-row-sub ellipsis">{entry.sub}</span>
          </span>
          <span className="sb-row-cta">{entry.cta.toLowerCase()} →</span>
        </button>
      ))}
    </div>
    <div className="sb-foot">
      <span className="sb-count">{card.rows.countLabel}</span>
      {card.rows.hasPager && (
        <div className="sb-pager">
          <button
            className="sb-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            ←
          </button>
          <span className="sb-pg-label">
            {card.rows.page + 1} of {card.rows.pages}
          </span>
          <button
            className="sb-pg"
            aria-label="Next page"
            onClick={card.rows.next}
            disabled={card.rows.atEnd}
          >
            →
          </button>
        </div>
      )}
    </div>
  </>
);

const Detail = ({ entry, card }: { entry: Entry; card: CardState }) => (
  <div className="sb-detail">
    <div className="sb-dhead">
      <button className="sb-back" aria-label="Back to list" onClick={card.back}>
        <span>
          <Icon d={PATHS.left} size={15} width={2.4} />
        </span>
      </button>
      <div className="sb-dtitle">
        <div className="sb-dname ellipsis">{entry.name}</div>
        <div className="sb-dsub ellipsis">{entry.kindLabel}</div>
      </div>
    </div>
    {entry.preview && (
      <>
        <div className="sb-sec-head">
          <span>preview</span>
        </div>
        <div className="sb-photo">
          <div className="sb-photo-tape" aria-hidden />
          <div className={`sb-photo-inner k-${entry.kind}`}>
            <PreviewMedia src={entry.preview} name={entry.name} />
          </div>
        </div>
      </>
    )}
    <p className="sb-ddesc clamp-2">{entry.desc}</p>
    <div className="sb-dfoot">
      <Tags
        tags={entry.tags.slice(0, 3)}
        className="sb-dtags"
        tagClassName="sb-tag"
      />
      <button
        className="sb-cta"
        onClick={() => card.activate(entry)}
        disabled={!entry.url}
      >
        {entry.cta}
      </button>
    </div>
  </div>
);

const Washi = () => (
  <>
    <div className="sb-washi sb-washi-l" aria-hidden />
    <div className="sb-washi sb-washi-r" aria-hidden />
  </>
);

const Front = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="sb-card">
    <Washi />
    <div className="sb-head">
      {profile.banner && (
        <div className="head-clip" aria-hidden>
          <BannerMedia banner={profile.banner} className="sb-banner" />
          <div className="sb-banner-shade" />
        </div>
      )}
      <div className="sb-id">
        <div className="sb-polaroid">
          <Avatar
            className="sb-avatar"
            src={profile.avatar}
            name={profile.displayName}
          />
          <svg
            className="sb-star"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path
              d={STAR}
              fill="#ffd23f"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinejoin="round"
              paintOrder="stroke"
            />
          </svg>
        </div>
        <div className="sb-id-text">
          <div className="sb-name ellipsis">{profile.displayName}</div>
          {profile.status && (
            <div className="sb-status clamp-2">
              <span>{profile.status}</span>
            </div>
          )}
          <Facts facts={profileFacts(profile)} className="sb-facts" />
        </div>
      </div>
    </div>
    {profile.bio && (
      <div className="sb-note-paper" aria-label="About me">
        <p className="clamp-2">{profile.bio}</p>
      </div>
    )}

    <Gallery card={card} className="sb-gallery" />

    <Hobbies card={card} className="sb-hobbies" />
    {card.socials.all.length > 0 && (
      <div className="sb-socials">
        {card.socials.visible.map((social) => (
          <button
            key={social.id}
            disabled={social.placeholder}
            data-placeholder={social.placeholder || undefined}
            className="sb-social"
            aria-label={social.aria}
            title={social.aria}
            onClick={social.open}
          >
            <SocialIcon kind={social.kind} size={18} />
          </button>
        ))}
        {card.socials.hasMore && (
          <button
            className="sb-more"
            aria-label={card.socials.moreAria}
            onClick={card.socials.cycle}
          >
            {card.socials.moreLabel}
          </button>
        )}
      </div>
    )}
    {card.song && <Song song={card.song} />}
    <div className="sb-footer">
      <DmButton card={card} className="sb-dm" />
      <FaceButtons card={card} face="profile" className="sb-flip-btn" />
    </div>
  </div>
);

/** The apps face and the Reddit face: whose page it is, then `children`. */
const Side = ({
  profile,
  card,
  face,
  label,
  children,
}: {
  profile: Profile;
  card: CardState;
  face: FaceId;
  label: ReactNode;
  children: ReactNode;
}) => (
  <div className={`sb-card is-${face}`}>
    <Washi />
    <div className="sb-back-head">
      <span className="sb-name sb-name-sm ellipsis">
        {profile.displayName}&apos;s
      </span>
      <span className="sb-back-sub">{label}</span>
    </div>
    {children}
    <div className="sb-footer">
      <FaceButtons card={card} face={face} className="sb-flip-btn" />
    </div>
  </div>
);

const Back = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <Side
    profile={profile}
    card={card}
    face="stuff"
    label={card.backLabel.toLowerCase()}
  >
    {card.detail ? (
      <Detail entry={card.detail} card={card} />
    ) : (
      <List card={card} />
    )}
  </Side>
);

const OnReddit = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <Side
    profile={profile}
    card={card}
    face="reddit"
    label={
      <span className="sb-on-reddit">
        <RedditMark size={14} />
        reddit page
      </span>
    }
  >
    <RedditStatsPanel
      card={card}
      className="sb-stats"
      title="on Reddit since"
    />
    {card.communities.items.length > 0 && (
      <section className="sb-mods" aria-label="Communities I moderate">
        <div className="sb-sec-head">
          <span>communities I moderate</span>
          <MiniPager
            pager={card.communities}
            noun="communities"
            className="sb-mini"
          />
        </div>
        <CommunityTiles
          card={card}
          className="sb-tiles"
          fallback={<Icon d={ENTRY_ICON.community} size={20} width={2.4} />}
        />
      </section>
    )}
  </Side>
);

export const Scrapbook = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, {
    pageSize: 4,
    communityPageSize: 3,
    control,
  });

  return (
    <div
      className={`card-board sb${mobile ? ' is-mobile' : ''}${
        card.face !== 'profile' ? ' is-flipped' : ''
      }`}
    >
      {card.effects && (
        <div className="fx-layer sb-fx" aria-hidden>
          <svg className="sb-plane" width="46" height="30" viewBox="0 0 24 16">
            <path
              d="M1 8L23 1l-6 14-4-5z"
              fill="#ffffff"
              stroke="#2b2a33"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M13 10L23 1"
              fill="none"
              stroke="#2b2a33"
              strokeWidth="1.2"
            />
          </svg>
          {CONFETTI.map(([x, w, h, color, duration, delay, round], i) => (
            <i
              key={i}
              className={`sb-bit${round ? ' is-round' : ''}`}
              style={{
                left: `${x}%`,
                width: w,
                height: h,
                background: color,
                animationDuration: `${duration}s`,
                animationDelay: `${delay}s`,
              }}
            />
          ))}
          {mobile &&
            PHONE_STICKERS.map((entry, i) => (
              <StickerShape
                key={i}
                entry={entry}
                className="sb-sticker"
                style={{ left: `${entry.x}%`, top: entry.y }}
              />
            ))}
        </div>
      )}
      <div className="sb-place">
        {card.effects &&
          !mobile &&
          SIDE_STICKERS.map((entry, i) => (
            <StickerShape
              key={i}
              entry={entry}
              className={`sb-sticker sb-side is-${entry.side}`}
              style={{
                top: entry.y,
                [entry.side === 'left' ? 'right' : 'left']:
                  `calc(100% + ${entry.gap}px)`,
              }}
            />
          ))}
        {!mobile && (
          <div className="sb-doodle" aria-hidden>
            <div className="sb-doodle-text">
              that&apos;s
              <br />
              <span className="sb-doodle-me">me!</span>
            </div>
            <svg
              className="sb-doodle-heart"
              width="18"
              height="18"
              viewBox="0 0 24 24"
            >
              <path
                d={SHAPES.heart}
                fill="none"
                stroke="#ff6b6b"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
            </svg>
            {/* pathLength lets the CSS draw each stroke in, whatever its length. */}
            <svg
              className="sb-doodle-arrow"
              width="104"
              height="120"
              viewBox="0 0 104 120"
            >
              <path
                className="sb-arrow-line"
                d="M44 66C38 90 62 102 100 82"
                pathLength={100}
                fill="none"
                stroke="#2b2a33"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                className="sb-arrow-head"
                d="M90 80.8L100 82L95.4 90.9"
                pathLength={100}
                fill="none"
                stroke="#2b2a33"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}

        <FlipCard
          className="sb-flip"
          card={card}
          faces={{
            profile: <Front profile={profile} card={card} />,
            stuff: <Back profile={profile} card={card} />,
            reddit: <OnReddit profile={profile} card={card} />,
          }}
        />
      </div>

      <DmPopup card={card} className="sb-dm-pop" />
    </div>
  );
};
