import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './terminal.css';
import { Icon } from '../../card/icons';
import { ENTRY_ICON, SOCIAL_ICON } from '../../card/paths';
import { Avatar, BannerMedia, Facts, Snoo, Tags } from '../../card/parts';
import { isRedditAvatar } from '../../../shared/profile';
import {
  profileFacts,
  useCard,
  type CardState,
  type Entry,
  type EntryKind,
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

const COMMAND: Record<EntryKind, string> = {
  app: 'open',
  game: 'run',
  tool: 'use',
  community: 'cd',
};

// [text, left %, top, size, duration, delay]
const GLYPHS: ReadonlyArray<
  readonly [string, number, number, number, number, number]
> = [
  ['{ }', 5, 120, 16, 9, 0],
  ['</>', 12, 300, 14, 11, -3],
  ['01', 8, 440, 18, 10, -6],
  ['=>', 16, 60, 14, 12, -2],
  ['&&', 3, 220, 13, 9.5, -7],
  ['$_', 84, 90, 16, 10, -1],
  ['[ ]', 90, 260, 14, 11, -4],
  [';', 86, 400, 18, 9, -6],
  ['()', 94, 160, 14, 12, -8],
  ['#', 81, 470, 16, 10, -2.5],
];

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'me';

const Song = ({ song }: { song: SongState }) => (
  <div className="te-song">
    <span className="te-note" aria-hidden>
      ♪
    </span>
    <div className="te-song-text ellipsis">
      <span className="te-bright">{song.title}</span>
      {song.artist && <span className="te-dim"> — {song.artist}</span>}
    </div>
    <div className="te-bar" aria-hidden>
      [
      <span className="te-bar-track">
        ··········
        <span
          className={
            song.progress === null ? 'te-bar-fill te-bar-sim' : 'te-bar-fill'
          }
          style={
            song.progress === null
              ? { animationPlayState: song.run }
              : {
                  width: `${Math.round(song.progress * 10)}ch`,
                  animation: 'none',
                }
          }
        >
          ##########
        </span>
      </span>
      ]
    </div>
    <button className="te-play" aria-label={song.label} onClick={song.toggle}>
      {song.playing ? '||' : '▶'}
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => (
  <>
    <div
      className="te-tabs"
      role="tablist"
      style={{
        gridTemplateColumns: `repeat(${card.tabs.length}, minmax(0, 1fr))`,
      }}
    >
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className="te-tab"
          role="tab"
          aria-selected={tab.active}
          onClick={tab.select}
        >
          ./{tab.id}
        </button>
      ))}
    </div>
    <div className="te-list">
      {card.isLinks && card.socials.all.length > 0 && (
        <div className="te-socials">
          {card.socials.visible.map((social) => (
            <button
              key={social.id}
              className="te-social"
              aria-label={social.aria}
              title={social.aria}
              onClick={social.open}
            >
              <Icon d={SOCIAL_ICON[social.kind]} size={18} width={2} />
            </button>
          ))}
          {card.socials.hasMore && (
            <button
              className="te-more"
              aria-label={card.socials.moreAria}
              onClick={card.socials.cycle}
            >
              {card.socials.moreLabel === '←' ? '<' : card.socials.moreLabel}
            </button>
          )}
        </div>
      )}
      {card.rows.items.map((entry) => (
        <button
          key={entry.id}
          className={`te-row k-${entry.kind}`}
          onClick={() => card.openEntry(entry)}
        >
          <span className="te-prompt" aria-hidden>
            &gt;
          </span>
          <span className="te-row-text">
            <span className="te-row-name ellipsis">{entry.name}</span>
            <span className="te-row-sub ellipsis">{entry.sub}</span>
          </span>
          <span className="te-cmd">
            {entry.url ? COMMAND[entry.kind] : 'soon'} ↵
          </span>
        </button>
      ))}
      {card.rows.items.length === 0 && !card.isLinks && (
        <p className="te-empty"># nothing here yet</p>
      )}
    </div>
    <div className="te-foot">
      <span className="te-count">-- {card.rows.countLabel} --</span>
      {card.rows.hasPager && (
        <div className="te-pager">
          <button
            className="te-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            <span>&lt;</span>
          </button>
          <span className="te-pg-label">
            {card.rows.pageLabel.replace(' / ', '/')}
          </span>
          <button
            className="te-pg"
            aria-label="Next page"
            onClick={card.rows.next}
            disabled={card.rows.atEnd}
          >
            <span>&gt;</span>
          </button>
        </div>
      )}
    </div>
  </>
);

const Detail = ({ entry, card }: { entry: Entry; card: CardState }) => (
  <div className={`te-detail k-${entry.kind}`}>
    <div className="te-dhead">
      <button className="te-back" onClick={card.back}>
        cd ..
      </button>
      <div className="te-dtitle">
        <div className="te-dname ellipsis">
          <span className="te-dim">$ {COMMAND[entry.kind]} </span>
          {entry.name}
        </div>
        <div className="te-dsub ellipsis">
          {entry.kindLabel} · {entry.sub}
        </div>
      </div>
    </div>
    <div className="te-live">
      {entry.preview && (
        <img
          className="te-live-img"
          src={entry.preview}
          alt={`Preview of ${entry.name}`}
        />
      )}
      <div className="te-live-badge">
        <span className="te-caret-blink">●</span> LIVE PREVIEW
      </div>
      {!entry.preview && (
        <>
          <div className="te-live-icon" aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} size={22} width={2} />
          </div>
          <div className="te-live-text">
            <div className="te-live-name ellipsis">{entry.name}</div>
            <div className="te-live-hint ellipsis">{entry.hint}</div>
            <div className="te-loading" aria-hidden>
              loading<span className="te-caret-blink">...</span>
            </div>
          </div>
        </>
      )}
    </div>
    <p className="te-ddesc clamp-2">{entry.desc}</p>
    <div className="te-dfoot">
      <Tags
        tags={entry.tags.slice(0, 3).map((tag) => `#${slug(tag)}`)}
        className="te-dtags"
        tagClassName="te-tag"
      />
      <button
        className="te-cta"
        onClick={() => card.activate(entry)}
        disabled={!entry.url}
      >
        ▶ {entry.cta}
      </button>
    </div>
  </div>
);

export const Terminal = ({ profile, mobile }: ThemeProps) => {
  const card = useCard(profile);
  const user = slug(profile.username || profile.displayName);
  const kinds = new Set(profile.items.map((item) => item.kind));
  const role =
    profile.status ||
    (kinds.has('game')
      ? 'game dev'
      : kinds.has('app')
        ? 'app dev'
        : 'redditor');

  return (
    <div className={`card-board te${mobile ? ' is-mobile' : ''}`}>
      {card.effects && (
        <div className="fx-layer" aria-hidden>
          {GLYPHS.filter(([, x]) => !mobile || x < 6 || x > 92).map(
            ([text, x, y, size, duration, delay], i) => (
              <div
                key={i}
                className="te-glyph"
                style={{
                  left: `${x}%`,
                  top: y,
                  fontSize: size,
                  animationDuration: `${duration}s`,
                  animationDelay: `${delay}s`,
                }}
              >
                {text}
              </div>
            )
          )}
        </div>
      )}

      <div className="te-window">
        <div className="te-scan" aria-hidden />
        <div className="te-titlebar">
          <span
            className="te-light"
            style={{ background: '#ff5f56' }}
            aria-hidden
          />
          <span
            className="te-light"
            style={{ background: '#ffbd2e' }}
            aria-hidden
          />
          <span
            className="te-light"
            style={{ background: '#27c93f' }}
            aria-hidden
          />
          <span className="te-path ellipsis">{user}@reddit:~$ </span>
          <span className="te-typed">whoami</span>
          <span className="te-caret" aria-hidden />
        </div>

        <div className="te-body">
          <div className="te-head">
            {profile.banner && (
              <div className="head-clip" aria-hidden>
                <BannerMedia banner={profile.banner} className="te-banner" />
                <div className="te-banner-shade" />
              </div>
            )}
            <div className="te-id">
              {isRedditAvatar(profile.avatar) ? (
                <Snoo className="te-snoo" src={profile.avatar} />
              ) : (
                <div className="te-frame">
                  <Avatar
                    className="te-avatar"
                    src={profile.avatar}
                    name={profile.displayName}
                  />
                </div>
              )}
              <div className="te-id-text">
                <div className="te-name ellipsis">{profile.displayName}</div>
                {profile.username && (
                  <div className="te-dim te-small ellipsis">
                    u/{profile.username}
                  </div>
                )}
                <div className="te-small ellipsis">
                  <span className="te-green">● online</span>
                  <span className="te-dim"> · {role}</span>
                </div>
                <Facts
                  facts={profileFacts(profile)}
                  className="te-facts"
                  icon={() => null}
                />
              </div>
            </div>
          </div>
          {profile.bio && (
            <p className="te-bio clamp-2">
              <span className="te-comment"># </span>
              {profile.bio}
            </p>
          )}
          {card.song && <Song song={card.song} />}
          {card.detail ? (
            <Detail entry={card.detail} card={card} />
          ) : (
            <List card={card} />
          )}
        </div>
      </div>
    </div>
  );
};
