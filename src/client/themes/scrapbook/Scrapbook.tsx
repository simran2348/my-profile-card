import '@fontsource/caveat/latin-700.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './scrapbook.css';
import { Icon, PlayPause, SocialIcon } from '../../card/icons';
import { ENTRY_ICON, PATHS, SHAPES } from '../../card/paths';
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
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

const STAR =
  'M12 2l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17l-6 3.3 1.3-6.7-5-4.6 6.8-.8z';
const BOLT = 'M13 2L4 14h7l-1 8 9-12h-7z';

type Sticker = {
  d: string;
  color: string;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  phone: boolean;
};
const sticker = (
  d: string,
  color: string,
  x: number,
  y: number,
  size: number,
  duration: number,
  delay: number,
  phone: boolean
): Sticker => ({
  d,
  color,
  x,
  y,
  size,
  duration,
  delay,
  phone,
});
const STICKERS: Sticker[] = [
  sticker(STAR, '#ffd23f', 8, 300, 40, 3.2, 0, false),
  sticker(SHAPES.heart, '#ff6b6b', 15, 420, 34, 2.6, -1, false),
  sticker(BOLT, '#3a86ff', 86, 90, 38, 3, -0.5, false),
  sticker(SHAPES.sparkle, '#ff9ecb', 84, 330, 40, 3.6, -1.5, false),
  sticker(STAR, '#caffbf', 90, 440, 28, 2.8, -0.8, false),
  sticker(SHAPES.heart, '#bdb2ff', 5, 170, 26, 3.4, -2, false),
  sticker(STAR, '#ffd23f', 84, 14, 34, 3.2, 0, true),
  // Phones: both bottom stickers sit on the left corner, clear of the flip
  // button on the right.
  sticker(SHAPES.heart, '#ff6b6b', 2, 470, 30, 2.6, -1, true),
  sticker(BOLT, '#3a86ff', 12, 482, 24, 3, -0.5, true),
];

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

    {card.song && <Song song={card.song} />}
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
        {card.communities.items.map((entry) => (
          <button
            key={entry.id}
            disabled={entry.placeholder}
            data-placeholder={entry.placeholder || undefined}
            className="sb-row sb-mod"
            onClick={() => card.activate(entry)}
          >
            <span className="sb-row-icon k-community" aria-hidden>
              <CommunityIcon
                src={entry.icon}
                fallback={
                  <Icon d={ENTRY_ICON.community} size={13} width={2.4} />
                }
              />
            </span>
            <span className="sb-row-text">
              <span className="sb-row-name ellipsis">{entry.name}</span>
            </span>
            {!entry.placeholder && <span className="sb-row-cta">visit →</span>}
          </button>
        ))}
      </section>
    )}
    <RedditStatsPanel
      card={card}
      className="sb-stats"
      title="on Reddit since"
    />
    <div className="sb-footer">
      <DmButton card={card} className="sb-dm" />
      <FlipButton card={card} side="front" className="sb-flip-btn" />
    </div>
  </div>
);

const Back = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="sb-card">
    <Washi />
    <div className="sb-back-head">
      <span className="sb-name sb-name-sm ellipsis">
        {profile.displayName}&apos;s
      </span>
      <span className="sb-back-sub">{card.backLabel.toLowerCase()}</span>
    </div>
    {card.detail ? (
      <Detail entry={card.detail} card={card} />
    ) : (
      <List card={card} />
    )}
    <div className="sb-footer">
      <FlipButton card={card} side="back" className="sb-flip-btn" />
    </div>
  </div>
);

export const Scrapbook = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, { pageSize: 4, control });

  return (
    <div
      className={`card-board sb${mobile ? ' is-mobile' : ''}${
        card.flipped ? ' is-flipped' : ''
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
          {STICKERS.filter((entry) => entry.phone === mobile).map(
            (entry, i) => (
              <svg
                key={i}
                className={`sb-sticker${entry.phone ? '' : ' sb-inner'}`}
                width={entry.size}
                height={entry.size}
                viewBox="0 0 24 24"
                style={{
                  left: `${entry.x}%`,
                  top: entry.y,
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
            )
          )}
        </div>
      )}
      <div className="sb-place">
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
          flipped={card.flipped}
          fit={card.fit}
          front={<Front profile={profile} card={card} />}
          back={card.canFlip ? <Back profile={profile} card={card} /> : null}
        />
      </div>

      <DmPopup card={card} className="sb-dm-pop" />
    </div>
  );
};
