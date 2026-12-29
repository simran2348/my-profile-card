import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/space-grotesk/latin-700.css';
import './nitro.css';
import { useId, type ReactNode } from 'react';
import type { NitroEffect, Profile } from '../../../shared/profile';
import { Icon, PlayPause, Shape, SocialIcon } from '../../card/icons';
import { ENTRY_ICON, PATHS, SHAPES } from '../../card/paths';
import {
  Avatar,
  BannerMedia,
  CommunityTiles,
  Eq,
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

const ACCENT = '#8b7bff';
const ACCENT2 = '#ff6fa3';

const EFFECTS: Record<NitroEffect, { shape: string; colors: string[] }> = {
  starfall: { shape: SHAPES.sparkle, colors: ['#ffffff', ACCENT, ACCENT2] },
  hearts: { shape: SHAPES.heart, colors: [ACCENT2, '#ffb3cf', '#ffffff'] },
  snow: { shape: SHAPES.dot, colors: ['#ffffff', '#dfe6ff', '#ffffff'] },
};

// [left %, size, duration, delay]
const FALL: ReadonlyArray<readonly [number, number, number, number]> = [
  [6, 9, 8, 0],
  [18, 7, 10, -3],
  [30, 10, 7, -6],
  [42, 6, 9, -1.5],
  [54, 8, 11, -4.5],
  [66, 7, 8, -7],
  [78, 9, 10, -2.5],
  [90, 6, 9, -5.5],
  [12, 5, 12, -8],
  [48, 5, 12, -9.5],
  [72, 5, 13, -10.5],
  [86, 8, 7, -0.5],
];

// [left %, top px, size, duration, delay]
const RISE: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [5, 360, 14, 9, 0],
  [13, 200, 10, 11, -3],
  [9, 80, 8, 8, -5],
  [16, 430, 12, 10, -7],
  [3, 260, 6, 12, -2],
  [83, 380, 14, 9.5, -1],
  [91, 230, 10, 12, -4],
  [80, 100, 8, 8.5, -6],
  [93, 440, 12, 10, -2.5],
  [87, 40, 6, 11, -8],
];

const STARS = [
  { x: 8, y: 14, d: 2.2 },
  { x: 28, y: 34, d: 3 },
  { x: 46, y: 10, d: 2.6 },
  { x: 64, y: 28, d: 3.4 },
  { x: 52, y: 48, d: 2 },
];

const Song = ({ song }: { song: SongState }) => (
  <div
    className={song.playing ? 'nt-song' : 'nt-song song-tap'}
    onClick={song.tapBar}
  >
    <svg
      className="nt-disc"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      style={{ animationPlayState: song.run }}
      aria-hidden
    >
      <circle cx="16" cy="16" r="15" fill="#0d0e12" />
      <circle
        cx="16"
        cy="16"
        r="11"
        fill="none"
        stroke="#33353f"
        strokeWidth="1"
      />
      <circle cx="16" cy="16" r="5" fill={ACCENT2} />
      <circle cx="16" cy="16" r="1.5" fill="#0d0e12" />
    </svg>
    <div className="nt-song-text">
      <div className="nt-song-line">
        <span className="nt-song-title ellipsis">{song.title}</span>
        {song.artist && (
          <span className="nt-song-artist ellipsis">{song.artist}</span>
        )}
      </div>
      {song.hint ? (
        <div className="song-hint nt-hint">{song.hint}</div>
      ) : (
        <div className="nt-prog" aria-hidden>
          <div
            className={progressClass(song, '')}
            style={progressStyle(song)}
          />
        </div>
      )}
    </div>
    <Eq run={song.run} className="nt-eq" />
    <MuteButton song={song} className="nt-mute" />
    <button className="nt-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} color="#17181d" />
      </span>
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => (
  <>
    <div className="nt-tabs" role="tablist">
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className="nt-tab"
          role="tab"
          aria-selected={tab.active}
          onClick={tab.select}
        >
          {tab.label}
        </button>
      ))}
    </div>
    <div className="nt-list">
      {card.rows.items.map((entry) => (
        <button
          key={entry.id}
          className="nt-row"
          onClick={() => card.openEntry(entry)}
        >
          <span className={`nt-row-icon tint-${entry.kind}`} aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} />
          </span>
          <span className="nt-row-text">
            <span className="nt-row-name ellipsis">{entry.name}</span>
            <span className="nt-row-sub ellipsis">{entry.sub}</span>
          </span>
          <span className={`nt-cta tint-${entry.kind}`}>{entry.cta}</span>
        </button>
      ))}
    </div>
    <div className="nt-foot">
      <span className="nt-count">{card.rows.countLabel}</span>
      {card.rows.hasPager && (
        <div className="nt-pager">
          <button
            className="nt-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            <span>
              <Icon d={PATHS.left} size={14} width={2.4} />
            </span>
          </button>
          <span className="nt-pg-label">{card.rows.pageLabel}</span>
          <button
            className="nt-pg"
            aria-label="Next page"
            onClick={card.rows.next}
            disabled={card.rows.atEnd}
          >
            <span>
              <Icon d={PATHS.right} size={14} width={2.4} />
            </span>
          </button>
        </div>
      )}
    </div>
  </>
);

const Detail = ({ entry, card }: { entry: Entry; card: CardState }) => (
  <div className="nt-detail">
    <div className="nt-dhead">
      <button className="nt-back" aria-label="Back to list" onClick={card.back}>
        <span>
          <Icon d={PATHS.left} size={16} width={2.4} />
        </span>
      </button>
      <div className="nt-dtitle">
        <div className="nt-dname ellipsis">{entry.name}</div>
        <div className="nt-dsub ellipsis">{entry.kindLabel}</div>
      </div>
    </div>
    {entry.preview && (
      <>
        <div className="nt-sec-head">
          <h3 className="nt-label">Preview</h3>
        </div>
        <div className="nt-live">
          <PreviewMedia src={entry.preview} name={entry.name} />
        </div>
      </>
    )}
    <p className="nt-ddesc clamp-2">{entry.desc}</p>
    <div className="nt-dfoot">
      <Tags
        tags={entry.tags.slice(0, 3)}
        className="nt-dtags"
        tagClassName="nt-tag"
      />
      <button
        className={`nt-dcta tint-${entry.kind}`}
        onClick={() => card.activate(entry)}
        disabled={!entry.url}
      >
        {entry.cta}
      </button>
    </div>
  </div>
);

/** The banner, or animated waves and stars when there isn't one. */
const Banner = ({ profile }: { profile: Profile }) =>
  profile.banner ? (
    <BannerMedia banner={profile.banner} className="nt-banner-media" />
  ) : (
    <>
      <svg
        className="nt-waves"
        width="850"
        height="64"
        viewBox="0 0 850 64"
        aria-hidden
      >
        <path
          d="M0 40Q42.5 18 85 40T170 40T255 40T340 40T425 40T510 40T595 40T680 40T765 40T850 40"
          fill="none"
          stroke={ACCENT2}
          strokeWidth="4"
        />
        <path
          d="M0 54Q42.5 36 85 54T170 54T255 54T340 54T425 54T510 54T595 54T680 54T765 54T850 54"
          fill="none"
          stroke="#ffffff"
          strokeOpacity=".4"
          strokeWidth="2"
        />
      </svg>
      {STARS.map((star, i) => (
        <div
          key={i}
          className="nt-star"
          style={{
            left: `${star.x}%`,
            top: star.y,
            animationDuration: `${star.d}s`,
          }}
          aria-hidden
        />
      ))}
    </>
  );

/** Falling shapes and a passing shine, inside the card on every face. */
const Fall = ({ fx }: { fx: (typeof EFFECTS)[NitroEffect] }) => (
  <div className="fx-layer nt-fx" aria-hidden>
    {FALL.map(([x, size, duration, delay], i) => (
      <div
        key={i}
        className="nt-fall"
        style={{
          left: `${x}%`,
          animationName: i % 2 ? 'nt-fallL' : 'nt-fallR',
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
        }}
      >
        <Shape d={fx.shape} size={size} color={fx.colors[i % 3] ?? '#ffffff'} />
      </div>
    ))}
    <div className="nt-shine" />
  </div>
);

const Communities = ({ card }: { card: CardState }) => (
  <section className="nt-mods" aria-label="Communities I moderate">
    <div className="nt-sec-head">
      <h3 className="nt-label">Communities I moderate</h3>
      <MiniPager
        pager={card.communities}
        noun="communities"
        className="nt-mini"
      />
    </div>
    <CommunityTiles
      card={card}
      className="nt-tiles"
      fallback={<Icon d={ENTRY_ICON.community} size={22} />}
    />
  </section>
);

/** The bio, inside a dotted border in the card's purple and pink. */
const About = ({ bio }: { bio: string }) => {
  const gradient = `nt-dots${useId().replace(/[^\w-]/g, '')}`;
  return (
    <section className="nt-about" aria-label="About me">
      <svg className="nt-about-dots" aria-hidden>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8b7bff" />
            <stop offset="0.5" stopColor="#ff6fa3" />
            <stop offset="1" stopColor="#8b7bff" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" rx="9" stroke={`url(#${gradient})`} />
      </svg>
      <h3 className="nt-label">About me</h3>
      <p className="nt-bio clamp-2">{bio}</p>
    </section>
  );
};

const Front = ({
  profile,
  card,
  fx,
}: {
  profile: Profile;
  card: CardState;
  fx: (typeof EFFECTS)[NitroEffect];
}) => (
  <div className="nt-frame">
    <div className="nt-ring" aria-hidden />
    <div className="nt-card">
      <div className="nt-banner">
        <Banner profile={profile} />
      </div>

      <div className="nt-av">
        <svg
          className="nt-av-ring"
          width="92"
          height="92"
          viewBox="0 0 92 92"
          aria-hidden
        >
          <circle
            cx="46"
            cy="46"
            r="44"
            fill="none"
            stroke={ACCENT2}
            strokeWidth="2.5"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <path
            d="M46 -4L47.6 .4 52 2 47.6 3.6 46 8 44.4 3.6 40 2 44.4 .4Z"
            fill="#ffffff"
          />
          <path
            d="M15 73L16.2 75.8 19 77 16.2 78.2 15 81 13.8 78.2 11 77 13.8 75.8Z"
            fill={ACCENT2}
          />
        </svg>
        <Avatar
          className="nt-av-img"
          src={profile.avatar}
          name={profile.displayName}
        />
      </div>

      <div className="nt-body">
        <div className="nt-id">
          <div className="nt-name ellipsis">{profile.displayName}</div>
          {profile.status && (
            <div className="nt-status clamp-2">{profile.status}</div>
          )}
          <Facts facts={profileFacts(profile)} className="nt-facts" />
        </div>
        {profile.bio && <About bio={profile.bio} />}
        <Hobbies card={card} className="nt-hobbies" />
        {card.socials.all.length > 0 && (
          <div className="nt-socials">
            {card.socials.visible.map((social) => (
              <button
                key={social.id}
                disabled={social.placeholder}
                data-placeholder={social.placeholder || undefined}
                className="nt-social"
                aria-label={social.aria}
                title={social.aria}
                onClick={social.open}
              >
                <SocialIcon kind={social.kind} size={18} />
              </button>
            ))}
            {card.socials.hasMore && (
              <button
                className="nt-more"
                aria-label={card.socials.moreAria}
                onClick={card.socials.cycle}
              >
                {card.socials.moreLabel}
              </button>
            )}
          </div>
        )}
        {card.song && <Song song={card.song} />}
      </div>
      <Gallery card={card} className="nt-gallery" />
      <div className="nt-footer">
        <DmButton card={card} className="nt-dm" />
        <FaceButtons card={card} face="profile" className="nt-flip-btn" />
      </div>
      {card.effects && <Fall fx={fx} />}
    </div>
  </div>
);

/** The apps face and the Reddit face: the banner again, who it belongs to, then `children`. */
const Side = ({
  profile,
  card,
  fx,
  face,
  label,
  children,
}: {
  profile: Profile;
  card: CardState;
  fx: (typeof EFFECTS)[NitroEffect];
  face: FaceId;
  label: ReactNode;
  children: ReactNode;
}) => (
  <div className="nt-frame">
    <div className="nt-ring" aria-hidden />
    <div className="nt-card">
      <div className="nt-banner nt-strip">
        <Banner profile={profile} />
      </div>
      <div className="nt-mini-id">
        <Avatar
          className="nt-mini-av"
          src={profile.avatar}
          name={profile.displayName}
        />
        <div className="nt-mini-text">
          <div className="nt-name nt-name-sm ellipsis">
            {profile.displayName}
          </div>
          <div className="nt-handle ellipsis">{label}</div>
        </div>
      </div>
      <div className={`nt-body nt-back-body is-${face}`}>{children}</div>
      <div className="nt-footer">
        <FaceButtons card={card} face={face} className="nt-flip-btn" />
      </div>
      {card.effects && <Fall fx={fx} />}
    </div>
  </div>
);

const Back = ({
  profile,
  card,
  fx,
}: {
  profile: Profile;
  card: CardState;
  fx: (typeof EFFECTS)[NitroEffect];
}) => (
  <Side
    profile={profile}
    card={card}
    fx={fx}
    face="stuff"
    label={card.backLabel}
  >
    {card.detail ? (
      <Detail entry={card.detail} card={card} />
    ) : (
      <List card={card} />
    )}
  </Side>
);

const OnReddit = ({
  profile,
  card,
  fx,
}: {
  profile: Profile;
  card: CardState;
  fx: (typeof EFFECTS)[NitroEffect];
}) => (
  <Side
    profile={profile}
    card={card}
    fx={fx}
    face="reddit"
    label={
      <span className="nt-on-reddit">
        <RedditMark size={12} />
        On Reddit
      </span>
    }
  >
    <RedditStatsPanel card={card} className="nt-stats" title="Redditor since" />
    {card.communities.items.length > 0 && <Communities card={card} />}
  </Side>
);

export const Nitro = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, {
    pageSize: 4,
    communityPageSize: 3,
    control,
  });
  const fx = EFFECTS[profile.nitroEffect];

  return (
    <div className={`card-board nt${mobile ? ' is-mobile' : ''}`}>
      {card.effects && (
        <div className="fx-layer" aria-hidden>
          {RISE.filter(([x]) => !mobile || x < 6 || x > 90).map(
            ([x, y, size, duration, delay], i) => (
              <div
                key={i}
                className="nt-rise"
                style={{
                  left: `${x}%`,
                  top: y,
                  animationDuration: `${duration}s`,
                  animationDelay: `${delay}s`,
                }}
              >
                <Shape
                  d={fx.shape}
                  size={size}
                  color={fx.colors[i % 3] ?? '#ffffff'}
                />
              </div>
            )
          )}
        </div>
      )}

      <FlipCard
        className="nt-flip"
        card={card}
        faces={{
          profile: <Front profile={profile} card={card} fx={fx} />,
          stuff: <Back profile={profile} card={card} fx={fx} />,
          reddit: <OnReddit profile={profile} card={card} fx={fx} />,
        }}
      />

      <DmPopup card={card} className="nt-dm-pop" />
    </div>
  );
};
