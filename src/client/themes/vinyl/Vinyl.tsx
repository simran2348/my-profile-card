import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './vinyl.css';
import { Icon, PlayPause, SocialIcon } from '../../card/icons';
import { ENTRY_ICON, PATHS } from '../../card/paths';
import type { Profile } from '../../../shared/profile';
import {
  Avatar,
  BannerMedia,
  CommunityIcon,
  Facts,
  DmButton,
  DmPopup,
  FlipButton,
  FlipCard,
  MiniPager,
  MuteButton,
  PreviewMedia,
  RedditStatsPanel,
  Tags,
} from '../../card/parts';
import { progressClass, progressStyle } from '../../card/style';
import {
  profileFacts,
  useCard,
  type CardState,
  type Entry,
  type Tab,
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

const SIDE: Record<Tab, string> = {
  apps: 'A',
  games: 'B',
  tools: 'C',
};
/** Tracks per page on the back. */
const PAGE = 4;
const NOTE = 'M10 18a3 3 0 1 1-3-3a3 3 0 0 1 3 3zM10 18V4l7 3';
const NOTES =
  'M9 18a3 3 0 1 1-3-3a3 3 0 0 1 3 3zM21 16a3 3 0 1 1-3-3a3 3 0 0 1 3 3zM9 18V5l12-2v13';

// [left %, top, size, duration, delay, double note]
const FLOATING: ReadonlyArray<
  readonly [number, number, number, number, number, boolean]
> = [
  [6, 380, 22, 9, 0, true],
  [14, 240, 18, 11, -3, false],
  [9, 100, 16, 8, -5, true],
  [17, 440, 20, 10, -7, false],
  [84, 400, 22, 9.5, -1, false],
  [91, 250, 18, 12, -4, true],
  [80, 120, 16, 8.5, -6, false],
  [93, 60, 20, 11, -8, true],
];
const BARS = [
  18, 30, 24, 40, 22, 34, 16, 28, 38, 20, 32, 26, 14, 36, 24, 30, 18, 40, 22,
  28, 34, 16, 26, 38, 20, 30, 24, 36,
];

const Song = ({ song }: { song: SongState }) => (
  <div
    className={song.playing ? 'vi-song' : 'vi-song song-tap'}
    onClick={song.tapBar}
  >
    <div className="vi-song-text">
      <div className="ellipsis">
        <span className="vi-song-title">{song.title}</span>
        {song.artist && (
          <span className="vi-song-artist"> · {song.artist}</span>
        )}
      </div>
      {song.hint ? (
        <div className="song-hint vi-hint">{song.hint}</div>
      ) : (
        <div className="vi-prog" aria-hidden>
          <div
            className={progressClass(song, '')}
            style={progressStyle(song)}
          />
        </div>
      )}
    </div>
    {!song.hint && (
      <span className="vi-onair" style={{ animationPlayState: song.run }}>
        {song.playing ? 'ON AIR' : 'PAUSED'}
      </span>
    )}
    <MuteButton song={song} className="vi-mute" />
    <button className="vi-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} size={13} color="#17110d" />
      </span>
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => {
  const side = SIDE[card.tab];
  const first = card.rows.page * PAGE;
  return (
    <>
      <div className="vi-tabs" role="tablist">
        {card.tabs.map((tab) => (
          <button
            key={tab.id}
            className="vi-tab"
            role="tab"
            aria-selected={tab.active}
            onClick={tab.select}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="vi-list">
        {card.rows.items.map((entry, i) => (
          <button
            key={entry.id}
            className={`vi-row k-${entry.kind}`}
            onClick={() => card.openEntry(entry)}
          >
            <span className="vi-track">
              {side}
              {first + i + 1}
            </span>
            <span className="vi-row-text">
              <span className="vi-row-name ellipsis">{entry.name}</span>
              <span className="vi-row-sub ellipsis">{entry.sub}</span>
            </span>
            <span className="vi-row-cta">{entry.cta}</span>
          </button>
        ))}
      </div>
      <div className="vi-foot">
        <span className="vi-count">
          Side {side} · {card.rows.countLabel}
        </span>
        {card.rows.hasPager && (
          <div className="vi-pager">
            <button
              className="vi-pg"
              aria-label="Previous page"
              onClick={card.rows.prev}
              disabled={card.rows.atStart}
            >
              <span>
                <Icon d={PATHS.left} size={14} width={2.4} />
              </span>
            </button>
            <span className="vi-pg-label">{card.rows.pageLabel}</span>
            <button
              className="vi-pg"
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
};

const Detail = ({ entry, card }: { entry: Entry; card: CardState }) => (
  <div className={`vi-detail k-${entry.kind}`}>
    <div className="vi-dhead">
      <button
        className="vi-pg vi-back"
        aria-label="Back to list"
        onClick={card.back}
      >
        <span>
          <Icon d={PATHS.left} size={15} width={2.4} />
        </span>
      </button>
      <div className="vi-dtitle">
        <div className="vi-dname ellipsis">{entry.name}</div>
        <div className="vi-dsub ellipsis">{entry.kindLabel}</div>
      </div>
    </div>
    {entry.preview && (
      <>
        <div className="vi-sec-head">
          <span>Preview</span>
        </div>
        <div className="vi-live">
          <PreviewMedia src={entry.preview} name={entry.name} />
        </div>
      </>
    )}
    <p className="vi-ddesc clamp-2">{entry.desc}</p>
    <div className="vi-dfoot">
      <Tags
        tags={entry.tags.slice(0, 3)}
        className="vi-dtags"
        tagClassName="vi-tag"
      />
      <button
        className="vi-cta"
        onClick={() => card.activate(entry)}
        disabled={!entry.url}
      >
        {entry.cta}
      </button>
    </div>
  </div>
);

const Front = ({
  profile,
  card,
  spinning,
  run,
}: {
  profile: Profile;
  card: CardState;
  spinning: boolean;
  run: 'running' | 'paused';
}) => (
  <div className="vi-card">
    <div className="vi-head">
      {profile.banner && (
        <div className="head-clip" aria-hidden>
          <BannerMedia banner={profile.banner} className="vi-banner" />
          <div className="vi-banner-shade" />
        </div>
      )}
      <div className="vi-id">
        <div className="vi-deck">
          <div className="vi-record" style={{ animationPlayState: run }}>
            <Avatar
              className="vi-label"
              src={profile.avatar}
              name={profile.displayName}
            />
          </div>
          <div className="vi-sheen" aria-hidden />
          <svg
            className="vi-arm"
            width="60"
            height="80"
            viewBox="0 0 60 80"
            style={{ transform: `rotate(${spinning ? 0 : -24}deg)` }}
            aria-hidden
          >
            <circle
              cx="48"
              cy="10"
              r="8"
              fill="#3a2a1f"
              stroke="#c4ad97"
              strokeWidth="2"
            />
            <path
              d="M48 10L40 46 22 66"
              fill="none"
              stroke="#c4ad97"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="14"
              y="62"
              width="14"
              height="9"
              rx="2"
              transform="rotate(-40 21 66)"
              fill="#f4a259"
            />
          </svg>
        </div>
        <div className="vi-id-text">
          <div className="vi-name ellipsis">{profile.displayName}</div>
          {profile.status && (
            <div className="vi-status clamp-2">{profile.status}</div>
          )}
          <Facts facts={profileFacts(profile)} className="vi-facts" />
        </div>
      </div>
    </div>
    {profile.bio && (
      <figure className="vi-liner" aria-label="About me">
        <span className="vi-quote vi-quote-open" aria-hidden>
          &ldquo;
        </span>
        <p className="clamp-2">{profile.bio}</p>
        <span className="vi-quote vi-quote-close" aria-hidden>
          &rdquo;
        </span>
      </figure>
    )}

    {card.song && <Song song={card.song} />}
    {card.socials.all.length > 0 && (
      <div className="vi-socials">
        {card.socials.visible.map((social) => (
          <button
            key={social.id}
            disabled={social.placeholder}
            data-placeholder={social.placeholder || undefined}
            className="vi-social"
            aria-label={social.aria}
            title={social.aria}
            onClick={social.open}
          >
            <SocialIcon kind={social.kind} size={18} />
          </button>
        ))}
        {card.socials.hasMore && (
          <button
            className="vi-more"
            aria-label={card.socials.moreAria}
            onClick={card.socials.cycle}
          >
            {card.socials.moreLabel}
          </button>
        )}
      </div>
    )}
    {card.communities.items.length > 0 && (
      <section className="vi-mods" aria-label="Communities I moderate">
        <div className="vi-sec-head">
          <span>Communities I moderate</span>
          <MiniPager
            pager={card.communities}
            noun="communities"
            className="vi-mini"
          />
        </div>
        {card.communities.items.map((entry) => (
          <button
            key={entry.id}
            disabled={entry.placeholder}
            data-placeholder={entry.placeholder || undefined}
            className="vi-row vi-mod k-community"
            onClick={() => card.activate(entry)}
          >
            <span className="vi-track" aria-hidden>
              <CommunityIcon
                src={entry.icon}
                className="vi-sub-icon"
                fallback={<Icon d={ENTRY_ICON.community} size={16} width={2} />}
              />
            </span>
            <span className="vi-row-text">
              <span className="vi-row-name ellipsis">{entry.name}</span>
            </span>
            {!entry.placeholder && (
              <span className="vi-row-cta">{entry.cta}</span>
            )}
          </button>
        ))}
      </section>
    )}
    <RedditStatsPanel
      card={card}
      className="vi-stats"
      title="On Reddit since"
    />
    <div className="vi-footer">
      <DmButton card={card} className="vi-dm" />
      <FlipButton card={card} side="front" className="vi-flip-btn" />
    </div>
  </div>
);

const Back = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="vi-card">
    <div className="vi-back-head">
      <span className="vi-mini-record" aria-hidden>
        <Avatar
          className="vi-mini-label"
          src={profile.avatar}
          name={profile.displayName}
        />
      </span>
      <div className="vi-back-text">
        <div className="vi-name vi-name-sm ellipsis">{profile.displayName}</div>
        <div className="vi-handle ellipsis">{card.backLabel}</div>
      </div>
    </div>
    {card.detail ? (
      <Detail entry={card.detail} card={card} />
    ) : (
      <List card={card} />
    )}
    <div className="vi-footer">
      <FlipButton card={card} side="back" className="vi-flip-btn" />
    </div>
  </div>
);

export const Vinyl = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, { pageSize: PAGE, control });
  // The record only turns while a song is playing.
  const spinning = card.song?.playing ?? false;
  const run = spinning ? 'running' : 'paused';

  return (
    <div className={`card-board vi${mobile ? ' is-mobile' : ''}`}>
      <div className="vi-glow" aria-hidden />
      {card.effects && (
        <div className="fx-layer" aria-hidden>
          {FLOATING.filter(([x]) => !mobile || x < 6 || x > 90).map(
            ([x, y, size, duration, delay, double], i) => (
              <svg
                key={i}
                className="vi-note"
                width={size}
                height={size}
                viewBox="0 0 24 24"
                style={{
                  left: `${x}%`,
                  top: y,
                  animationDuration: `${duration}s`,
                  animationDelay: `${delay}s`,
                }}
              >
                <path
                  d={double ? NOTES : NOTE}
                  fill="none"
                  stroke={double ? '#f4a259' : '#e9c46a'}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )
          )}
          <div className="vi-eq">
            {BARS.map((height, i) => (
              <span
                key={i}
                style={{
                  height,
                  animationDuration: `${0.7 + (i % 5) * 0.15}s`,
                  animationDelay: `${-(i % 7) * 0.13}s`,
                  animationPlayState: run,
                }}
              />
            ))}
          </div>
        </div>
      )}

      <FlipCard
        className="vi-flip"
        flipped={card.flipped}
        fit={card.fit}
        front={
          <Front profile={profile} card={card} spinning={spinning} run={run} />
        }
        back={card.canFlip ? <Back profile={profile} card={card} /> : null}
      />

      <DmPopup card={card} className="vi-dm-pop" />
    </div>
  );
};
