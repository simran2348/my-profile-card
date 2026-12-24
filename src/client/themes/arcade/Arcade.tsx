import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/vt323/latin-400.css';
import './arcade.css';
import type { CSSProperties } from 'react';
import { Icon } from '../../card/icons';
import { SOCIAL_ICON } from '../../card/paths';
import {
  Avatar,
  BannerMedia,
  CommunityIcon,
  Facts,
  FlipButton,
  FlipCard,
  MiniPager,
  MuteButton,
  Snoo,
  Tags,
} from '../../card/parts';
import { isRedditAvatar, type Profile } from '../../../shared/profile';
import { pickFor, progressClass, progressStyle } from '../../card/style';
import {
  profileFacts,
  useCard,
  type CardState,
  type Entry,
  type EntryKind,
  type FactKind,
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

const PALETTE = [
  '#2de2e6',
  '#ff3d81',
  '#ffd23f',
  '#7cff6b',
  '#ff8f3d',
  '#b18cff',
];

// 8×8 pixel icons.
const PIX: Record<EntryKind, string> = {
  app: 'M0 0h3v3H0zM5 0h3v3H5zM0 5h3v3H0zM5 5h3v3H5z',
  game: 'M1 2h6v1h1v4H6V6H2v1H0V3h1zM2 3h1v1h1v1H3v1H2V5H1V4h1zM5 4h1v1H5zM6 3h1v1H6z',
  tool: 'M3 0h2v1h1v1h1v1h1v2H7v1H6v1H5v1H3V7H2V6H1V5H0V3h1V2h1V1h1zM3 3v2h2V3z',
  community: 'M0 0h8v5H4v1H3v1H2v1H1V5H0zM2 2v1h4V2z',
};
const PIX_PLAY = 'M1 0h2v1h1v1h1v1h1v2H5v1H4v1H3v1H1z';
const PIX_PAUSE = 'M1 0h2v8H1zM5 0h2v8H5z';
const PIX_SOUND = 'M0 2h2V1h1V0h1v8H3V7H2V6H0zM5 3h1v2H5zM7 1h1v6H7z';
const PIX_MUTED =
  'M0 2h2V1h1V0h1v8H3V7H2V6H0zM5 2h1v1H5zM7 2h1v1H7zM6 3h1v1H6zM5 4h1v1H5zM7 4h1v1H7z';
const PIX_LEFT = 'M5 0h1v8H5V7H4V6H3V5H2V3h1V2h1V1h1z';
const PIX_RIGHT = 'M2 0h1v1h1v1h1v1h1v2H5v1H4v1H3v1H2z';
const PIX_FACT: Record<FactKind, string> = {
  pronouns: 'M0 0h8v5H3v1H2v1H1V5H0z',
  age: 'M3 0h1v2H3zM1 3h6v1H1zM0 4h8v4H0z',
  gender: 'M3 0h2v1h1v2H5v1H3V3H2V1h1zM1 5h6v1h1v2H0V6h1z',
};
const PIX_NOTE = 'M3 0h5v5H7V2H4v5H1V5h2z';
const PIX_HEART =
  'M1 0h2v1h1V0h2v1h1v3h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1H0V1h1z';

// [left %, top, size, duration, shown on phones]
const STARS: ReadonlyArray<readonly [number, number, number, number, boolean]> =
  [
    [4, 30, 3, 1.4, true],
    [14, 120, 2, 2, false],
    [9, 210, 3, 1.8, false],
    [5, 330, 2, 2.4, true],
    [17, 400, 3, 1.6, false],
    [11, 490, 2, 2.2, true],
    [84, 14, 2, 1.9, true],
    [94, 90, 3, 1.5, true],
    [88, 170, 2, 2.3, false],
    [96, 280, 3, 1.7, true],
    [83, 330, 2, 2.1, false],
    [92, 400, 3, 1.3, false],
    [30, 10, 2, 2.6, true],
    [60, 22, 2, 1.9, true],
    [45, 496, 2, 2.5, true],
    [70, 500, 2, 1.8, true],
  ];
const HEARTS = [
  { x: 9, y: 150, delay: 0, m: false },
  { x: 14, y: 360, delay: -0.6, m: false },
  { x: 86, y: 120, delay: -0.3, m: false },
  { x: 90, y: 300, delay: -1, m: false },
  { x: 8, y: 6, delay: -0.4, m: true },
  { x: 84, y: 486, delay: -0.9, m: true },
];
const COINS = [
  { x: 15, y: 80, delay: 0, m: false },
  { x: 6, y: 270, delay: -0.4, m: false },
  { x: 94, y: 210, delay: -0.2, m: false },
  { x: 84, y: 390, delay: -0.8, m: false },
  { x: 88, y: 8, delay: -0.5, m: true },
  { x: 12, y: 488, delay: -0.1, m: true },
];

const Pix = ({
  d,
  size,
  color,
  style,
}: {
  d: string;
  size: number;
  color: string;
  style?: CSSProperties;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 8 8"
    shapeRendering="crispEdges"
    style={style}
    aria-hidden
  >
    <path d={d} fill={color} fillRule="evenodd" />
  </svg>
);

const tint = (entry: Entry) => pickFor(entry.id, PALETTE);

const Song = ({ song }: { song: SongState }) => (
  <div className="ar-song">
    <Pix d={PIX_NOTE} size={16} color="#ffd23f" style={{ flex: 'none' }} />
    <div className="ar-song-text">
      <div className="ellipsis">
        <span className="ar-white">{song.title}</span>
        {song.artist && <span className="ar-muted"> · {song.artist}</span>}
      </div>
      <div className="ar-prog" aria-hidden>
        <div className={progressClass(song, '')} style={progressStyle(song)} />
      </div>
    </div>
    <span className="ar-eq" aria-hidden>
      {[10, 14, 8, 12].map((height, i) => (
        <span
          key={i}
          style={{
            height,
            animationDelay: `${[0, -0.3, -0.5, -0.15][i]}s`,
            animationPlayState: song.run,
          }}
        />
      ))}
    </span>
    <MuteButton
      song={song}
      className="ar-mute"
      icon={(muted) => (
        <Pix d={muted ? PIX_MUTED : PIX_SOUND} size={16} color="#ffd23f" />
      )}
    />
    <button
      className="ar-play"
      aria-label={song.label}
      onClick={song.toggle}
      data-skip-autoplay
    >
      <Pix d={song.playing ? PIX_PAUSE : PIX_PLAY} size={14} color="#ffd23f" />
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => (
  <>
    <div
      className="ar-tabs"
      style={{
        gridTemplateColumns: `repeat(${card.tabs.length}, minmax(0, 1fr))`,
      }}
    >
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className="ar-tab"
          aria-pressed={tab.active}
          onClick={tab.select}
        >
          {tab.label}
        </button>
      ))}
    </div>
    <div className="ar-area">
      <div className="ar-grid">
        {card.rows.items.map((entry) => (
          <button
            key={entry.id}
            className="ar-cart"
            onClick={() => card.openEntry(entry)}
          >
            <span className="ar-cart-label" style={{ background: tint(entry) }}>
              <Pix d={PIX[entry.kind]} size={26} color="#12122a" />
            </span>
            <span className="ar-cart-title clamp-2">{entry.name}</span>
            <span className="ar-cart-cta" style={{ color: tint(entry) }}>
              {entry.cta} ▶
            </span>
          </button>
        ))}
      </div>
    </div>
    <div className="ar-foot">
      <span className="ar-count">{card.rows.countLabel}</span>
      {card.rows.hasPager && (
        <div className="ar-pager">
          <button
            className="ar-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            <Pix d={PIX_LEFT} size={12} color="#ffd23f" />
          </button>
          <span className="ar-pg-label">
            {card.rows.pageLabel.replace(' / ', '/')}
          </span>
          <button
            className="ar-pg"
            aria-label="Next page"
            onClick={card.rows.next}
            disabled={card.rows.atEnd}
          >
            <Pix d={PIX_RIGHT} size={12} color="#ffd23f" />
          </button>
        </div>
      )}
    </div>
  </>
);

const Detail = ({ entry, card }: { entry: Entry; card: CardState }) => {
  const color = tint(entry);
  return (
    <div className="ar-detail">
      <div className="ar-dhead">
        <button className="ar-back" onClick={card.back}>
          ◀ BACK
        </button>
        <div className="ar-dtitle">
          <div className="ar-dname ellipsis">{entry.name}</div>
          <div className="ar-dsub ellipsis" style={{ color }}>
            {entry.kindLabel} · {entry.sub}
          </div>
        </div>
      </div>
      <div className="ar-live" style={{ borderColor: color }}>
        {entry.preview && (
          <img
            className="ar-live-img"
            src={entry.preview}
            alt={`Preview of ${entry.name}`}
          />
        )}
        <span className="ar-live-badge">● LIVE PREVIEW</span>
        {!entry.preview && (
          <>
            <Pix
              d={PIX[entry.kind]}
              size={32}
              color={color}
              style={{
                marginTop: 12,
                flex: 'none',
                animation: 'ar-bob 1.2s steps(3) infinite',
              }}
            />
            <div className="ar-live-text">
              <div className="ar-live-name ellipsis">{entry.name}</div>
              <div className="ar-live-hint ellipsis">{entry.hint}</div>
            </div>
          </>
        )}
      </div>
      <p className="ar-ddesc clamp-2">{entry.desc}</p>
      <div className="ar-dfoot">
        <Tags
          tags={entry.tags.slice(0, 2)}
          className="ar-dtags"
          tagClassName="ar-tag"
        />
        <button
          className="ar-cta"
          onClick={() => card.activate(entry)}
          disabled={!entry.url}
        >
          ▶ {entry.cta}
        </button>
      </div>
    </div>
  );
};

const Front = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="ar-card">
    <div className="ar-head">
      {profile.banner && (
        <div className="head-clip" aria-hidden>
          <BannerMedia banner={profile.banner} className="ar-banner" />
          <div className="ar-banner-shade" />
        </div>
      )}
      <div className="ar-top">
        <span className="ar-blink" style={{ color: '#2de2e6' }}>
          PLAYER 1
        </span>
        <span style={{ color: '#ffd23f' }}>READY</span>
      </div>

      <div className="ar-id">
        {isRedditAvatar(profile.avatar) ? (
          <Snoo className="ar-snoo" src={profile.avatar} />
        ) : (
          <Avatar
            className="ar-avatar"
            src={profile.avatar}
            name={profile.displayName}
          />
        )}
        <div className="ar-id-text">
          <div className="ar-name ellipsis">{profile.displayName}</div>
          {profile.username && (
            <div className="ar-muted ar-line ellipsis">
              u/{profile.username}
            </div>
          )}
          {profile.status && (
            <div className="ar-line ar-class ellipsis">{profile.status}</div>
          )}
          <Facts
            facts={profileFacts(profile)}
            className="ar-facts"
            icon={(kind) => (
              <Pix d={PIX_FACT[kind]} size={8} color="currentColor" />
            )}
          />
        </div>
      </div>
    </div>
    {profile.bio && (
      <div className="ar-dialog" aria-label="About me">
        <p className="clamp-2">{profile.bio}</p>
      </div>
    )}

    {card.song && <Song song={card.song} />}
    {card.socials.all.length > 0 && (
      <div className="ar-socials">
        {card.socials.visible.map((social) => (
          <button
            key={social.id}
            className="ar-social"
            aria-label={social.aria}
            title={social.aria}
            onClick={social.open}
          >
            <Icon
              d={SOCIAL_ICON[social.kind]}
              size={18}
              width={2.4}
              color="#e0e0ff"
            />
          </button>
        ))}
        {card.socials.hasMore && (
          <button
            className="ar-more"
            aria-label={card.socials.moreAria}
            onClick={card.socials.cycle}
          >
            {card.socials.moreLabel === '←' ? '◀' : card.socials.moreLabel}
          </button>
        )}
      </div>
    )}
    {card.communities.items.length > 0 && (
      <section className="ar-mods" aria-label="Communities I moderate">
        <div className="ar-sec-head">
          <span>MOD OF</span>
          <MiniPager
            pager={card.communities}
            noun="communities"
            className="ar-mini"
          />
        </div>
        <div className="ar-subs">
          {card.communities.items.map((entry) => (
            <button
              key={entry.id}
              className="ar-cart ar-cart-h"
              onClick={() => card.activate(entry)}
            >
              <span
                className="ar-cart-side"
                style={{ background: tint(entry) }}
              >
                <CommunityIcon
                  src={entry.icon}
                  className="ar-sub-icon"
                  fallback={<Pix d={PIX.community} size={14} color="#12122a" />}
                />
              </span>
              <span className="ar-cart-body">
                <span className="ar-cart-name ellipsis">{entry.name}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    )}
    <div className="ar-footer">
      <FlipButton card={card} side="front" className="ar-flip-btn" />
    </div>
  </div>
);

const Back = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="ar-card">
    <div className="ar-top ar-back-top">
      <span className="ar-blink ellipsis" style={{ color: '#2de2e6' }}>
        {profile.displayName}
      </span>
      <span style={{ color: '#ffd23f' }}>INVENTORY</span>
    </div>
    {card.detail ? (
      <Detail entry={card.detail} card={card} />
    ) : (
      <List card={card} />
    )}
    <div className="ar-footer">
      <FlipButton card={card} side="back" className="ar-flip-btn" />
    </div>
  </div>
);

export const Arcade = ({ profile, mobile }: ThemeProps) => {
  const card = useCard(profile, { pageSize: 6, socialPageSize: 5 });
  const keep = <T extends { m: boolean }>(list: readonly T[]) =>
    list.filter((entry) => !mobile || entry.m);

  return (
    <div className={`card-board ar${mobile ? ' is-mobile' : ''}`}>
      {card.effects && (
        <div className="fx-layer" aria-hidden>
          {STARS.filter(([, , , , phone]) => !mobile || phone).map(
            ([x, y, size, duration], i) => (
              <div
                key={i}
                className="ar-star"
                style={{
                  left: `${x}%`,
                  top: y,
                  width: size,
                  height: size,
                  animationDuration: `${duration}s`,
                }}
              />
            )
          )}
          {keep(HEARTS).map((heart, i) => (
            <Pix
              key={`h${i}`}
              d={PIX_HEART}
              size={21}
              color="#ff3d81"
              style={{
                position: 'absolute',
                left: `${heart.x}%`,
                top: heart.y,
                animation: `ar-bob 1.6s steps(4) ${heart.delay}s infinite`,
              }}
            />
          ))}
          {keep(COINS).map((coin, i) => (
            <svg
              key={`c${i}`}
              width="18"
              height="18"
              viewBox="0 0 8 8"
              shapeRendering="crispEdges"
              style={{
                position: 'absolute',
                left: `${coin.x}%`,
                top: coin.y,
                animation: `ar-coin 1.2s steps(4) ${coin.delay}s infinite`,
              }}
            >
              <path
                d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1z"
                fill="#ffd23f"
              />
              <path d="M3 2h2v4H3z" fill="#c98a00" />
            </svg>
          ))}
          {!mobile && (
            <>
              <div
                className="ar-up"
                style={{ left: '7%', top: 40, color: '#7cff6b' }}
              >
                1UP
              </div>
              <div
                className="ar-up"
                style={{
                  left: '84%',
                  top: 456,
                  color: '#2de2e6',
                  animationDelay: '-.7s',
                }}
              >
                2UP
              </div>
            </>
          )}
        </div>
      )}

      <FlipCard
        className="ar-flip"
        flipped={card.flipped}
        front={<Front profile={profile} card={card} />}
        back={card.canFlip ? <Back profile={profile} card={card} /> : null}
      />

      <div className="ar-scan" aria-hidden />
    </div>
  );
};
