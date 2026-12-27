import '@fontsource/sora/latin-400.css';
import '@fontsource/sora/latin-600.css';
import '@fontsource/sora/latin-700.css';
import '@fontsource/nunito/latin-900.css';
import './deepsea.css';
import { Icon, PlayPause, SocialIcon } from '../../card/icons';
import { ENTRY_ICON, PATHS } from '../../card/paths';
import {
  Avatar,
  BannerMedia,
  CommunityIcon,
  Eq,
  Facts,
  DmButton,
  DmPopup,
  FlipButton,
  FlipCard,
  MiniPager,
  MuteButton,
  PreviewMedia,
  RedditStatsPanel,
  Snoo,
  Tags,
} from '../../card/parts';
import { isRedditAvatar, type Profile } from '../../../shared/profile';
import { progressClass, progressStyle } from '../../card/style';
import {
  profileFacts,
  useCard,
  type CardState,
  type Entry,
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

const BEAMS = [
  { x: 12, w: 70, d: 9 },
  { x: 46, w: 110, d: 12 },
  { x: 78, w: 60, d: 10 },
];
const FISH = [
  {
    y: 70,
    size: 34,
    opacity: 0.55,
    color: '#5fd3f3',
    name: 'ds-swimR',
    d: 18,
    delay: 0,
  },
  {
    y: 400,
    size: 26,
    opacity: 0.5,
    color: '#ff8a6b',
    name: 'ds-swimL',
    d: 22,
    delay: -8,
  },
  {
    y: 250,
    size: 22,
    opacity: 0.35,
    color: '#9cc3dc',
    name: 'ds-swimR',
    d: 26,
    delay: -14,
  },
];
const JELLIES = [
  { x: 6, y: 120, d: 4 },
  { x: 87, y: 230, d: 5 },
];
const KELP = [
  { x: 1, h: 120, d: 4, c: '#1f7a55' },
  { x: 6, h: 84, d: 5, c: '#2e9a6a' },
  { x: 88, h: 104, d: 4.5, c: '#1f7a55' },
  { x: 94, h: 70, d: 5.5, c: '#2e9a6a' },
];
// [left %, size, duration, delay, in front of the card]
const BUBBLES: ReadonlyArray<
  readonly [number, number, number, number, boolean]
> = [
  [4, 10, 9, 0, false],
  [10, 6, 11, -3, false],
  [16, 14, 8, -6, false],
  [84, 8, 10, -1.5, false],
  [90, 12, 9, -4.5, false],
  [95, 6, 12, -7, false],
  [26, 8, 10, -2, true],
  [44, 6, 12, -5, true],
  [62, 10, 9, -8, true],
  [74, 7, 11, -3.5, true],
  [36, 5, 13, -9, true],
  [56, 9, 10, -6.5, true],
];
const BOLTS = [0, 45, 90, 135, 180, 225, 270, 315].map((angle) => ({
  x: Math.round((38 + 35 * Math.cos((angle * Math.PI) / 180) - 2.5) * 10) / 10,
  y: Math.round((38 + 35 * Math.sin((angle * Math.PI) / 180) - 2.5) * 10) / 10,
}));

const Bubble = ({
  x,
  size,
  duration,
  delay,
  front,
}: {
  x: number;
  size: number;
  duration: number;
  delay: number;
  front: boolean;
}) => (
  <div
    className="ds-bubble"
    style={{
      left: `${x}%`,
      width: size,
      height: size,
      zIndex: front ? 3 : 1,
      animationDuration: `${duration}s`,
      animationDelay: `${delay}s`,
    }}
  />
);

const Song = ({ song }: { song: SongState }) => (
  <div
    className={song.playing ? 'ds-song' : 'ds-song song-tap'}
    onClick={song.tapBar}
  >
    <div className="ds-sonar" aria-hidden>
      <span style={{ animationPlayState: song.run }} />
      <span />
    </div>
    <div className="ds-song-text">
      <div className="ellipsis">
        <span className="ds-song-title">{song.title}</span>
        {song.artist && (
          <span className="ds-song-artist"> · {song.artist}</span>
        )}
      </div>
      {song.hint ? (
        <div className="song-hint ds-hint">{song.hint}</div>
      ) : (
        <div className="ds-prog" aria-hidden>
          <div
            className={progressClass(song, '')}
            style={progressStyle(song)}
          />
        </div>
      )}
    </div>
    <Eq run={song.run} className="ds-eq" />
    <MuteButton song={song} className="ds-mute" />
    <button className="ds-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} size={13} color="#04223f" />
      </span>
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => (
  <>
    <div
      className="ds-tabs"
      role="tablist"
      style={{
        gridTemplateColumns: `repeat(${card.tabs.length}, minmax(0, 1fr))`,
      }}
    >
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className="ds-tab"
          role="tab"
          aria-selected={tab.active}
          onClick={tab.select}
        >
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
    <div className="ds-list">
      {card.rows.items.map((entry) => (
        <button
          key={entry.id}
          className={`ds-row k-${entry.kind}`}
          onClick={() => card.openEntry(entry)}
        >
          <span className="ds-row-icon" aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} size={15} width={2.3} />
          </span>
          <span className="ds-row-text">
            <span className="ds-row-name ellipsis">{entry.name}</span>
            <span className="ds-row-sub ellipsis">{entry.sub}</span>
          </span>
          <span className="ds-row-cta">{entry.cta}</span>
        </button>
      ))}
    </div>
    <div className="ds-foot">
      <span className="ds-count">{card.rows.countLabel}</span>
      {card.rows.hasPager && (
        <div className="ds-pager">
          <button
            className="ds-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            <span>
              <Icon d={PATHS.left} size={14} width={2.4} />
            </span>
          </button>
          <span className="ds-pg-label">{card.rows.pageLabel}</span>
          <button
            className="ds-pg"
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
  <div className={`ds-detail k-${entry.kind}`}>
    <div className="ds-dhead">
      <button
        className="ds-pg ds-back"
        aria-label="Back to list"
        onClick={card.back}
      >
        <span>
          <Icon d={PATHS.left} size={15} width={2.4} />
        </span>
      </button>
      <div className="ds-dtitle">
        <div className="ds-dname ellipsis">{entry.name}</div>
        <div className="ds-dsub ellipsis">{entry.kindLabel}</div>
      </div>
    </div>
    {entry.preview && (
      <>
        <div className="ds-sec-head">
          <span>Preview</span>
        </div>
        <div className="ds-live">
          <PreviewMedia src={entry.preview} name={entry.name} />
          <div
            className="ds-live-bubble"
            style={{ left: '70%', width: 8, height: 8 }}
            aria-hidden
          />
          <div
            className="ds-live-bubble"
            style={{
              left: '84%',
              width: 5,
              height: 5,
              animationDuration: '2.4s',
              animationDelay: '-1s',
            }}
            aria-hidden
          />
        </div>
      </>
    )}
    <p className="ds-ddesc clamp-2">{entry.desc}</p>
    <div className="ds-dfoot">
      <Tags
        tags={entry.tags.slice(0, 3)}
        className="ds-dtags"
        tagClassName="ds-tag"
      />
      <button
        className="ds-cta"
        onClick={() => card.activate(entry)}
        disabled={!entry.url}
      >
        {entry.cta}
      </button>
    </div>
  </div>
);

const Front = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="ds-card">
    <div className="ds-head">
      {profile.banner && (
        <div className="head-clip" aria-hidden>
          <BannerMedia banner={profile.banner} className="ds-banner" />
          <div className="ds-banner-shade" />
        </div>
      )}
      <div className="ds-id">
        {isRedditAvatar(profile.avatar) ? (
          <Snoo className="ds-snoo" src={profile.avatar} />
        ) : (
          <div className="ds-porthole">
            <div className="ds-brass" />
            {BOLTS.map((bolt, i) => (
              <span
                key={i}
                className="ds-bolt"
                style={{ left: bolt.x, top: bolt.y }}
                aria-hidden
              />
            ))}
            <Avatar
              className="ds-avatar"
              src={profile.avatar}
              name={profile.displayName}
            />
          </div>
        )}
        <div className="ds-id-text">
          <div className="ds-name ellipsis">{profile.displayName}</div>
          {profile.status && (
            <div className="ds-mood clamp-2">{profile.status}</div>
          )}
          <Facts facts={profileFacts(profile)} className="ds-facts" />
        </div>
      </div>
    </div>
    {profile.bio && (
      <div className="ds-glass" aria-label="About me">
        <p className="clamp-2">{profile.bio}</p>
      </div>
    )}
    {card.song && <Song song={card.song} />}
    {card.socials.all.length > 0 && (
      <div className="ds-socials">
        {card.socials.visible.map((social) => (
          <button
            key={social.id}
            disabled={social.placeholder}
            data-placeholder={social.placeholder || undefined}
            className="ds-social"
            aria-label={social.aria}
            title={social.aria}
            onClick={social.open}
          >
            <SocialIcon kind={social.kind} size={18} />
          </button>
        ))}
        {card.socials.hasMore && (
          <button
            className="ds-more"
            aria-label={card.socials.moreAria}
            onClick={card.socials.cycle}
          >
            {card.socials.moreLabel}
          </button>
        )}
      </div>
    )}
    {card.communities.items.length > 0 && (
      <section className="ds-mods" aria-label="Communities I moderate">
        <div className="ds-sec-head">
          <span>Communities I moderate</span>
          <MiniPager
            pager={card.communities}
            noun="communities"
            className="ds-mini"
          />
        </div>
        {card.communities.items.map((entry) => (
          <button
            key={entry.id}
            disabled={entry.placeholder}
            data-placeholder={entry.placeholder || undefined}
            className="ds-row ds-mod k-community"
            onClick={() => card.activate(entry)}
          >
            <span className="ds-row-icon" aria-hidden>
              <CommunityIcon
                src={entry.icon}
                fallback={
                  <Icon d={ENTRY_ICON.community} size={14} width={2.2} />
                }
              />
            </span>
            <span className="ds-row-text">
              <span className="ds-row-name ellipsis">{entry.name}</span>
            </span>
            {!entry.placeholder && (
              <span className="ds-row-cta">{entry.cta}</span>
            )}
          </button>
        ))}
      </section>
    )}
    <RedditStatsPanel card={card} className="ds-stats" title="Redditor since" />
    <div className="ds-footer">
      <DmButton card={card} className="ds-dm" />
      <FlipButton card={card} side="front" className="ds-flip-btn" />
    </div>
  </div>
);

const Back = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="ds-card">
    <div className="ds-back-head">
      <div className="ds-name ds-name-sm ellipsis">{profile.displayName}</div>
      <div className="ds-handle ellipsis">{card.backLabel}</div>
    </div>
    {card.detail ? (
      <Detail entry={card.detail} card={card} />
    ) : (
      <List card={card} />
    )}
    <div className="ds-footer">
      <FlipButton card={card} side="back" className="ds-flip-btn" />
    </div>
  </div>
);

export const DeepSea = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, { pageSize: 4, control });
  const bubbles = BUBBLES.filter(
    ([x, , , , front]) => !mobile || x < 8 || x > 92 || front
  );

  return (
    <div className={`card-board ds${mobile ? ' is-mobile' : ''}`}>
      <div className="fx-layer" aria-hidden>
        {BEAMS.map((beam, i) => (
          <div
            key={i}
            className="ds-beam"
            style={{
              left: `${beam.x}%`,
              width: beam.w,
              animationDuration: `${beam.d}s`,
            }}
          />
        ))}
        {card.effects &&
          FISH.map((fish, i) => (
            <svg
              key={i}
              className="ds-fish"
              width={fish.size}
              height={fish.size}
              viewBox="0 0 28 24"
              style={{
                top: fish.y,
                opacity: fish.opacity,
                animation: `${fish.name} ${fish.d}s linear ${fish.delay}s infinite`,
              }}
            >
              <path
                d="M2 12c4-6 12-7 18-3l5-4v14l-5-4c-6 4-14 3-18-3z"
                fill={fish.color}
              />
              <circle cx="8" cy="11" r="1.3" fill="#041a33" />
            </svg>
          ))}
        {card.effects &&
          !mobile &&
          JELLIES.map((jelly, i) => (
            <svg
              key={i}
              className="ds-jelly"
              width="44"
              height="70"
              viewBox="0 0 44 70"
              style={{
                left: `${jelly.x}%`,
                top: jelly.y,
                animationDuration: `${jelly.d}s`,
              }}
            >
              <path
                d="M4 24C4 10 12 2 22 2s18 8 18 22c-4-2-8-2-12 0-4-2-8-2-12 0-4-2-8-2-12 0z"
                fill="rgba(255,138,216,.55)"
              />
              <path
                d="M10 26c-2 10 4 18 0 30M18 26c2 12-4 20 2 34M26 26c-2 12 4 20-2 34M34 26c2 10-4 18 0 30"
                fill="none"
                stroke="rgba(255,170,226,.6)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          ))}
        {KELP.map((kelp, i) => (
          <svg
            key={i}
            className="ds-kelp"
            width="34"
            height={kelp.h}
            viewBox="0 0 34 120"
            preserveAspectRatio="none"
            style={{ left: `${kelp.x}%`, animationDuration: `${kelp.d}s` }}
          >
            <path
              d="M17 120C9 96 25 78 15 56S23 20 17 0"
              fill="none"
              stroke={kelp.c}
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
        ))}
        {card.effects &&
          bubbles
            .filter(([, , , , front]) => !front)
            .map(([x, size, duration, delay], i) => (
              <Bubble
                key={i}
                x={x}
                size={size}
                duration={duration}
                delay={delay}
                front={false}
              />
            ))}
      </div>

      <FlipCard
        className="ds-flip"
        flipped={card.flipped}
        fit={card.fit}
        front={<Front profile={profile} card={card} />}
        back={card.canFlip ? <Back profile={profile} card={card} /> : null}
      />

      {card.effects && (
        <div className="fx-layer ds-front" aria-hidden>
          {bubbles
            .filter(([, , , , front]) => front)
            .map(([x, size, duration, delay], i) => (
              <Bubble
                key={i}
                x={x}
                size={size}
                duration={duration}
                delay={delay}
                front
              />
            ))}
        </div>
      )}

      <DmPopup card={card} className="ds-dm-pop" />
    </div>
  );
};
