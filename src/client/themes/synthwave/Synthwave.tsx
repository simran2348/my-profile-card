import '@fontsource/audiowide/latin-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './synthwave.css';
import { Icon, PlayPause } from '../../card/icons';
import { ENTRY_ICON, PATHS, SOCIAL_ICON } from '../../card/paths';
import { Avatar, BannerMedia, Eq, Facts, Snoo, Tags } from '../../card/parts';
import { isRedditAvatar } from '../../../shared/profile';
import { progressClass, progressStyle } from '../../card/style';
import {
  handleLine,
  profileFacts,
  useCard,
  type CardState,
  type Entry,
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

// [left %, top, size, duration]
const STARS: ReadonlyArray<readonly [number, number, number, number]> = [
  [4, 20, 2, 2.2],
  [12, 70, 1.5, 3],
  [20, 30, 2, 2.6],
  [28, 90, 1.5, 2],
  [8, 150, 2, 3.4],
  [16, 200, 1.5, 2.8],
  [72, 24, 2, 2.4],
  [80, 80, 1.5, 3.1],
  [88, 36, 2, 2.2],
  [95, 120, 1.5, 2.9],
  [76, 170, 2, 2.5],
  [92, 210, 1.5, 3.3],
  [40, 14, 1.5, 2.1],
  [60, 40, 2, 2.7],
  [34, 60, 1.5, 3],
  [66, 100, 1.5, 2.3],
];
const PALMS = [
  { x: 3, d: 5 },
  { x: 83, d: 6 },
];
const FROND =
  'M46 54C32 40 16 42 4 52M46 54C36 34 24 26 10 26M46 54C52 32 64 26 80 30M46 54C60 44 72 48 84 60M46 54C46 38 42 26 36 16';
const TRUNK = 'M44 150C46 118 38 86 46 54';

const Song = ({ song }: { song: SongState }) => (
  <div className="sw-song">
    <div className="sw-sonar" aria-hidden>
      <span style={{ animationPlayState: song.run }} />
      <span />
    </div>
    <div className="sw-song-text">
      <div className="ellipsis">
        <span className="sw-song-title">{song.title}</span>
        {song.artist && (
          <span className="sw-song-artist"> · {song.artist}</span>
        )}
      </div>
      <div className="sw-prog" aria-hidden>
        <div className={progressClass(song, '')} style={progressStyle(song)} />
      </div>
    </div>
    <Eq run={song.run} className="sw-eq" />
    <button className="sw-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} size={13} color="#120624" />
      </span>
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => (
  <>
    <div className="sw-tabs" role="tablist">
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className="sw-tab"
          role="tab"
          aria-selected={tab.active}
          onClick={tab.select}
        >
          {tab.label.toUpperCase()}
        </button>
      ))}
    </div>
    <div className="sw-list">
      {card.isLinks && card.socials.all.length > 0 && (
        <div className="sw-socials">
          {card.socials.visible.map((social) => (
            <button
              key={social.id}
              className="sw-social"
              aria-label={social.aria}
              title={social.aria}
              onClick={social.open}
            >
              <Icon d={SOCIAL_ICON[social.kind]} size={18} width={2} />
            </button>
          ))}
          {card.socials.hasMore && (
            <button
              className="sw-more"
              aria-label={card.socials.moreAria}
              onClick={card.socials.cycle}
            >
              {card.socials.moreLabel}
            </button>
          )}
        </div>
      )}
      {card.rows.items.map((entry) => (
        <button
          key={entry.id}
          className={`sw-row k-${entry.kind}`}
          onClick={() => card.openEntry(entry)}
        >
          <span className="sw-row-icon" aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} width={2} />
          </span>
          <span className="sw-row-text">
            <span className="sw-row-name ellipsis">{entry.name}</span>
            <span className="sw-row-sub ellipsis">{entry.sub}</span>
          </span>
          <span className="sw-row-cta">{entry.cta.toUpperCase()} ›</span>
        </button>
      ))}
      {card.rows.items.length === 0 && !card.isLinks && (
        <p className="sw-empty">Nothing here yet.</p>
      )}
    </div>
    <div className="sw-foot">
      <span className="sw-count">{card.rows.countLabel}</span>
      {card.rows.hasPager && (
        <div className="sw-pager">
          <button
            className="sw-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            <span>
              <Icon d={PATHS.left} size={14} width={2.4} />
            </span>
          </button>
          <span className="sw-pg-label">{card.rows.pageLabel}</span>
          <button
            className="sw-pg"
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
  <div className={`sw-detail k-${entry.kind}`}>
    <div className="sw-dhead">
      <button
        className="sw-pg sw-back"
        aria-label="Back to list"
        onClick={card.back}
      >
        <span>
          <Icon d={PATHS.left} size={16} width={2.4} />
        </span>
      </button>
      <div className="sw-dtitle">
        <div className="sw-dname ellipsis">{entry.name}</div>
        <div className="sw-dsub ellipsis">
          {entry.kindLabel} · {entry.sub}
        </div>
      </div>
    </div>
    <div className="sw-live">
      {entry.preview && (
        <img
          className="sw-live-img"
          src={entry.preview}
          alt={`Preview of ${entry.name}`}
        />
      )}
      <div className="sw-live-badge">
        <span />
        LIVE PREVIEW
      </div>
      {!entry.preview && (
        <>
          <div className="sw-live-icon" aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} size={22} width={2} />
          </div>
          <div className="sw-live-text">
            <div className="sw-live-name ellipsis">{entry.name}</div>
            <div className="sw-live-hint ellipsis">{entry.hint}</div>
            <div className="sw-live-bar" aria-hidden>
              <div />
            </div>
          </div>
        </>
      )}
    </div>
    <p className="sw-ddesc clamp-2">{entry.desc}</p>
    <div className="sw-dfoot">
      <Tags
        tags={entry.tags.slice(0, 3)}
        className="sw-dtags"
        tagClassName="sw-tag"
      />
      <button
        className="sw-cta"
        onClick={() => card.activate(entry)}
        disabled={!entry.url}
      >
        {entry.cta.toUpperCase()}
      </button>
    </div>
  </div>
);

export const Synthwave = ({ profile, mobile }: ThemeProps) => {
  const card = useCard(profile);
  const kinds = new Set(profile.items.map((item) => item.kind));
  const badge = kinds.has('game')
    ? 'GAME DEV'
    : kinds.has('app')
      ? 'APP DEV'
      : 'REDDITOR';

  return (
    <div className={`card-board sw${mobile ? ' is-mobile' : ''}`}>
      <div className="fx-layer" aria-hidden>
        {card.effects &&
          STARS.map(([x, y, size, duration], i) => (
            <div
              key={i}
              className="sw-star"
              style={{
                left: `${x}%`,
                top: y,
                width: size,
                height: size,
                animationDuration: `${duration}s`,
              }}
            />
          ))}
        <div className="sw-sun">
          <div style={{ top: 128, height: 4 }} />
          <div style={{ top: 146, height: 6 }} />
          <div style={{ top: 165, height: 8 }} />
          <div style={{ top: 185, height: 10 }} />
        </div>
        <svg
          className="sw-mountains"
          width="100%"
          height="80"
          viewBox="0 0 640 80"
          preserveAspectRatio="none"
        >
          <path
            d="M0 80L0 52 60 30 110 50 170 14 230 46 290 26 350 52 410 18 470 44 530 22 590 48 640 34 640 80Z"
            fill="#1d0b3a"
            stroke="#ff2fd0"
            strokeWidth="1.5"
          />
        </svg>
        <div className="sw-floor">
          <div className="sw-grid" />
        </div>
        <div className="sw-horizon" />
        {!mobile &&
          PALMS.map((palm, i) => (
            <svg
              key={i}
              className="sw-palm"
              width="90"
              height="150"
              viewBox="0 0 90 150"
              style={{ left: `${palm.x}%`, animationDuration: `${palm.d}s` }}
            >
              <g fill="none" strokeLinecap="round">
                <g stroke="#ff2fd0" strokeWidth="8">
                  <path d={TRUNK} />
                  <path d={FROND} />
                </g>
                <g stroke="#1d0b3a" strokeWidth="4">
                  <path d={TRUNK} />
                  <path d={FROND} />
                </g>
              </g>
            </svg>
          ))}
      </div>

      <div className="sw-card">
        <div className="sw-neon" aria-hidden />
        <div className="sw-head">
          {profile.banner && (
            <div className="head-clip" aria-hidden>
              <BannerMedia banner={profile.banner} className="sw-banner" />
              <div className="sw-banner-shade" />
            </div>
          )}
          <div className="sw-id">
            {isRedditAvatar(profile.avatar) ? (
              <Snoo className="sw-snoo" src={profile.avatar} />
            ) : (
              <div className="sw-ring">
                <Avatar
                  className="sw-avatar"
                  src={profile.avatar}
                  name={profile.displayName}
                />
              </div>
            )}
            <div className="sw-id-text">
              <div className="sw-name ellipsis">
                {profile.displayName.toUpperCase()}
              </div>
              <div className="sw-handle ellipsis">{handleLine(profile)}</div>
              <div className="sw-tags">
                <span className="sw-badge">{badge}</span>
                <Facts facts={profileFacts(profile)} className="sw-facts" />
              </div>
            </div>
          </div>
        </div>
        {profile.bio && <p className="sw-bio clamp-2">{profile.bio}</p>}
        {card.song && <Song song={card.song} />}
        {card.detail ? (
          <Detail entry={card.detail} card={card} />
        ) : (
          <List card={card} />
        )}
      </div>
    </div>
  );
};
