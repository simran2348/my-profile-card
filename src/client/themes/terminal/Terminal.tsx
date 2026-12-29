import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './terminal.css';
import type { ReactNode } from 'react';
import { SocialIcon } from '../../card/icons';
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
  Snoo,
  Tags,
} from '../../card/parts';
import { isRedditAvatar, type Profile } from '../../../shared/profile';
import {
  profileFacts,
  useCard,
  type CardState,
  type Entry,
  type EntryKind,
  type FaceId,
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
  <div
    className={song.playing ? 'te-song' : 'te-song song-tap'}
    onClick={song.tapBar}
  >
    <span className="te-note" aria-hidden>
      ♪
    </span>
    <div className="te-song-text ellipsis">
      <span className="te-bright">{song.title}</span>
      {song.artist && <span className="te-dim"> — {song.artist}</span>}
    </div>
    {song.hint ? (
      <div className="te-bar te-hint">{song.hint}</div>
    ) : (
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
    )}
    <MuteButton song={song} className="te-mute" />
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
        <div className="te-dsub ellipsis">{entry.kindLabel}</div>
      </div>
    </div>
    {entry.preview && (
      <>
        <div className="te-sec-head">
          <span>preview</span>
        </div>
        <div className="te-live">
          <PreviewMedia src={entry.preview} name={entry.name} />
        </div>
      </>
    )}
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

type SideProps = { profile: Profile; card: CardState; user: string };

/** The window's title bar, with a command typed out at the prompt. */
const TitleBar = ({ user, command }: { user: string; command: string }) => (
  <div className="te-titlebar">
    <span className="te-light" style={{ background: '#ff5f56' }} aria-hidden />
    <span className="te-light" style={{ background: '#ffbd2e' }} aria-hidden />
    <span className="te-light" style={{ background: '#27c93f' }} aria-hidden />
    <span className="te-path ellipsis">{user}@reddit:~$ </span>
    <span className="te-typed">{command}</span>
    <span className="te-caret" aria-hidden />
  </div>
);

/** The status line along the bottom: just the buttons, in the middle. */
const StatusBar = ({ card, face }: { card: CardState; face: FaceId }) => (
  <div className="te-status">
    {face === 'profile' && <DmButton card={card} className="te-dm" />}
    <FaceButtons card={card} face={face} className="te-flip-btn" />
  </div>
);

const Front = ({ profile, card, user }: SideProps) => (
  <div className="te-window">
    <div className="te-scan" aria-hidden />
    <TitleBar user={user} command="whoami" />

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
            <div className="te-name">
              <span className="ellipsis">{profile.displayName}</span>
              <span className="te-name-cursor" aria-hidden />
            </div>
            {profile.status && (
              <div className="te-small te-mood clamp-2">
                <span className="te-dim">&gt; </span>
                {profile.status}
              </div>
            )}
            <Facts
              facts={profileFacts(profile)}
              className="te-facts"
              icon={() => null}
            />
          </div>
        </div>
      </div>
      {profile.bio && (
        <div className="te-about" aria-label="About me">
          <div className="te-about-cmd" aria-hidden>
            <span className="te-green">$</span> cat about.txt
          </div>
          <p className="clamp-4">{profile.bio}</p>
        </div>
      )}
      <Gallery
        card={card}
        className="te-gallery"
        arrows={{ prev: '<', next: '>' }}
      />
      <Hobbies card={card} className="te-hobbies" />
      {card.socials.all.length > 0 && (
        <div className="te-socials">
          {card.socials.visible.map((social) => (
            <button
              key={social.id}
              disabled={social.placeholder}
              data-placeholder={social.placeholder || undefined}
              className="te-social"
              aria-label={social.aria}
              title={social.aria}
              onClick={social.open}
            >
              <SocialIcon kind={social.kind} size={18} />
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
      {card.song && <Song song={card.song} />}
    </div>
    <StatusBar card={card} face="profile" />
  </div>
);

/** The apps face and the Reddit face: a typed command, the name, then `children`. */
const Side = ({
  profile,
  card,
  user,
  face,
  command,
  label,
  children,
}: SideProps & {
  face: FaceId;
  command: string;
  label: ReactNode;
  children: ReactNode;
}) => (
  <div className={`te-window is-${face}`}>
    <div className="te-scan" aria-hidden />
    <TitleBar user={user} command={command} />
    <div className="te-body">
      <div className="te-back-head ellipsis">
        <span className="te-name-sm">{profile.displayName}</span>
        <span className="te-dim"> · </span>
        {label}
      </div>
      {children}
    </div>
    <StatusBar card={card} face={face} />
  </div>
);

const Back = ({ profile, card, user }: SideProps) => (
  <Side
    profile={profile}
    card={card}
    user={user}
    face="stuff"
    command="ls -la"
    label={<span className="te-dim">{card.backLabel.toLowerCase()}</span>}
  >
    {card.detail ? (
      <Detail entry={card.detail} card={card} />
    ) : (
      <List card={card} />
    )}
  </Side>
);

const OnReddit = ({ profile, card, user }: SideProps) => (
  <Side
    profile={profile}
    card={card}
    user={user}
    face="reddit"
    command="reddit"
    label={
      <span className="te-on-reddit">
        <RedditMark size={12} />
        on reddit
      </span>
    }
  >
    <RedditStatsPanel
      card={card}
      className="te-stats"
      title="$ whoami --since"
    />
    {card.communities.items.length > 0 && (
      <section className="te-mods" aria-label="Communities I moderate">
        <div className="te-sec-head">
          <span>
            <span className="te-green">$</span> ls /r --mod
          </span>
          <MiniPager
            pager={card.communities}
            noun="communities"
            className="te-mini"
          />
        </div>
        <CommunityTiles
          card={card}
          className="te-tiles"
          fallback={<span className="te-tile-glyph">r/</span>}
        />
      </section>
    )}
  </Side>
);

export const Terminal = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, {
    pageSize: 4,
    communityPageSize: 3,
    control,
  });
  const user = slug(profile.username || profile.displayName);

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

      <FlipCard
        className="te-flip"
        card={card}
        faces={{
          profile: <Front profile={profile} card={card} user={user} />,
          stuff: <Back profile={profile} card={card} user={user} />,
          reddit: <OnReddit profile={profile} card={card} user={user} />,
        }}
      />

      <DmPopup card={card} className="te-dm-pop" />
    </div>
  );
};
