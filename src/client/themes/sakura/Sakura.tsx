import '@fontsource/cormorant-garamond/latin-700.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import '@fontsource/cormorant-garamond/latin-700-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './sakura.css';
import type { ReactNode } from 'react';
import { Icon, PlayPause, SocialIcon } from '../../card/icons';
import { ENTRY_ICON, PATHS } from '../../card/paths';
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
import {
  initialOf,
  isRedditAvatar,
  type Profile,
} from '../../../shared/profile';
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

// [left %, size, duration, delay]
const PETALS: ReadonlyArray<readonly [number, number, number, number]> = [
  [4, 12, 9, 0],
  [12, 10, 11, -3],
  [22, 14, 8, -6],
  [31, 9, 12, -1.5],
  [40, 12, 10, -4.5],
  [49, 10, 9, -7],
  [58, 13, 11, -2.5],
  [67, 9, 8, -5.5],
  [76, 12, 12, -8],
  [85, 10, 10, -9.5],
  [93, 13, 9, -10.5],
  [17, 8, 13, -0.5],
  [53, 8, 14, -11],
  [88, 8, 13, -3.5],
];

const Song = ({ song }: { song: SongState }) => (
  <div
    className={song.playing ? 'sk-song' : 'sk-song song-tap'}
    onClick={song.tapBar}
  >
    <span className="sk-note" aria-hidden>
      ♪
    </span>
    <div className="sk-song-text">
      <div className="ellipsis">
        <span className="sk-song-title">{song.title}</span>
        {song.artist && (
          <span className="sk-song-artist"> · {song.artist}</span>
        )}
      </div>
      {song.hint ? (
        <div className="song-hint sk-hint">{song.hint}</div>
      ) : (
        <div className="sk-prog" aria-hidden>
          <div
            className={progressClass(song, '')}
            style={progressStyle(song)}
          />
        </div>
      )}
    </div>
    <MuteButton song={song} className="sk-mute" />
    <button className="sk-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} size={12} color="#c8323f" />
      </span>
    </button>
  </div>
);

const List = ({ card }: { card: CardState }) => (
  <>
    <div className="sk-tabs" role="tablist">
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className="sk-tab"
          role="tab"
          aria-selected={tab.active}
          onClick={tab.select}
        >
          {tab.label}
        </button>
      ))}
    </div>
    <div className="sk-list">
      {card.rows.items.map((entry) => (
        <button
          key={entry.id}
          className={`sk-row k-${entry.kind}`}
          onClick={() => card.openEntry(entry)}
        >
          <span className="sk-row-icon" aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} size={14} />
          </span>
          <span className="sk-row-text">
            <span className="sk-row-name ellipsis">{entry.name}</span>
            <span className="sk-row-sub ellipsis">{entry.sub}</span>
          </span>
          <span className="sk-row-cta">{entry.cta} →</span>
        </button>
      ))}
    </div>
    <div className="sk-foot">
      <span className="sk-count">{card.rows.countLabel}</span>
      {card.rows.hasPager && (
        <div className="sk-pager">
          <button
            className="sk-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            <span>
              <Icon d={PATHS.left} size={14} />
            </span>
          </button>
          <span className="sk-pg-label">{card.rows.pageLabel}</span>
          <button
            className="sk-pg"
            aria-label="Next page"
            onClick={card.rows.next}
            disabled={card.rows.atEnd}
          >
            <span>
              <Icon d={PATHS.right} size={14} />
            </span>
          </button>
        </div>
      )}
    </div>
  </>
);

const Detail = ({ entry, card }: { entry: Entry; card: CardState }) => (
  <div className={`sk-detail k-${entry.kind}`}>
    <div className="sk-dhead">
      <button
        className="sk-pg sk-back"
        aria-label="Back to list"
        onClick={card.back}
      >
        <span>
          <Icon d={PATHS.left} size={15} />
        </span>
      </button>
      <div className="sk-dtitle">
        <div className="sk-dname ellipsis">{entry.name}</div>
        <div className="sk-dsub ellipsis">{entry.kindLabel}</div>
      </div>
    </div>
    {entry.preview && (
      <>
        <div className="sk-sec-head">
          <span>Preview</span>
        </div>
        <div className="sk-frame">
          <div className="sk-frame-inner">
            <PreviewMedia src={entry.preview} name={entry.name} />
          </div>
        </div>
      </>
    )}
    <p className="sk-ddesc clamp-2">{entry.desc}</p>
    <div className="sk-dfoot">
      <Tags
        tags={entry.tags.slice(0, 3)}
        className="sk-dtags"
        tagClassName="sk-tag"
      />
      <button
        className="sk-cta"
        onClick={() => card.activate(entry)}
        disabled={!entry.url}
      >
        {entry.cta}
      </button>
    </div>
  </div>
);

type SideProps = { profile: Profile; card: CardState; seal: string };

const Front = ({ profile, card, seal }: SideProps) => (
  <div className="sk-card">
    <div className="sk-seal" aria-hidden>
      {seal}
    </div>
    <div className="sk-head">
      {profile.banner && (
        <div className="head-clip" aria-hidden>
          <BannerMedia banner={profile.banner} className="sk-banner" />
          <div className="sk-banner-shade" />
        </div>
      )}
      <div className="sk-id">
        {isRedditAvatar(profile.avatar) ? (
          <Snoo className="sk-snoo" src={profile.avatar} />
        ) : (
          <div className="sk-ring">
            <Avatar
              className="sk-avatar"
              src={profile.avatar}
              name={profile.displayName}
            />
          </div>
        )}
        <div className="sk-id-text">
          <div className="sk-name ellipsis">
            <span>{profile.displayName}</span>
          </div>
          {profile.status && (
            <div className="sk-status clamp-2">{profile.status}</div>
          )}
          <Facts facts={profileFacts(profile)} className="sk-facts" />
        </div>
      </div>
    </div>
    {profile.bio && (
      <div className="sk-about" aria-label="About me">
        <p className="clamp-4">{profile.bio}</p>
      </div>
    )}
    <Gallery card={card} className="sk-gallery" />
    <Hobbies card={card} className="sk-hobbies" />
    {card.socials.all.length > 0 && (
      <div className="sk-socials">
        {card.socials.visible.map((social) => (
          <button
            key={social.id}
            disabled={social.placeholder}
            data-placeholder={social.placeholder || undefined}
            className="sk-social"
            aria-label={social.aria}
            title={social.aria}
            onClick={social.open}
          >
            <SocialIcon kind={social.kind} size={18} />
          </button>
        ))}
        {card.socials.hasMore && (
          <button
            className="sk-more"
            aria-label={card.socials.moreAria}
            onClick={card.socials.cycle}
          >
            {card.socials.moreLabel}
          </button>
        )}
      </div>
    )}
    {card.song && <Song song={card.song} />}
    <div className="sk-footer">
      <DmButton card={card} className="sk-dm" />
      <FaceButtons card={card} face="profile" className="sk-flip-btn" />
    </div>
  </div>
);

/** The apps face and the Reddit face: the seal and name, then `children`. */
const Side = ({
  profile,
  card,
  seal,
  face,
  label,
  children,
}: SideProps & { face: FaceId; label: ReactNode; children: ReactNode }) => (
  <div className={`sk-card is-${face}`}>
    <div className="sk-seal" aria-hidden>
      {seal}
    </div>
    <div className="sk-back-head">
      <div className="sk-name sk-name-sm ellipsis">
        <span>{profile.displayName}</span>
      </div>
      <div className="sk-handle ellipsis">{label}</div>
    </div>
    {children}
    <div className="sk-footer">
      <FaceButtons card={card} face={face} className="sk-flip-btn" />
    </div>
  </div>
);

const Back = ({ profile, card, seal }: SideProps) => (
  <Side
    profile={profile}
    card={card}
    seal={seal}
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

const OnReddit = ({ profile, card, seal }: SideProps) => (
  <Side
    profile={profile}
    card={card}
    seal={seal}
    face="reddit"
    label={
      <span className="sk-on-reddit">
        <RedditMark size={13} />
        On Reddit
      </span>
    }
  >
    <RedditStatsPanel
      card={card}
      className="sk-stats"
      title="On Reddit since"
    />
    {card.communities.items.length > 0 && (
      <section className="sk-mods" aria-label="Communities I moderate">
        <div className="sk-sec-head">
          <span>Communities I moderate</span>
          <MiniPager
            pager={card.communities}
            noun="communities"
            className="sk-mini"
          />
        </div>
        <CommunityTiles
          card={card}
          className="sk-tiles"
          fallback={<Icon d={ENTRY_ICON.community} size={18} width={2.2} />}
        />
      </section>
    )}
  </Side>
);

export const Sakura = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, {
    pageSize: 4,
    communityPageSize: 3,
    control,
  });
  const seal = initialOf(profile.displayName);

  return (
    <div className={`card-board sk${mobile ? ' is-mobile' : ''}`}>
      <div className="sk-sun" aria-hidden />
      <svg
        className="sk-hills"
        width="100%"
        height="170"
        viewBox="0 0 640 170"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          d="M0 170L0 90 70 50 130 84 200 30 270 78 330 54 400 96 470 40 540 82 600 60 640 74 640 170Z"
          fill="#e6e8ef"
        />
        <path
          d="M0 170L0 124 90 92 160 120 240 86 320 126 400 100 480 132 560 98 640 118 640 170Z"
          fill="#d3d8e3"
        />
      </svg>
      <div className="sk-mist" aria-hidden>
        <div />
      </div>
      {!mobile && (
        <svg
          className="sk-branch"
          width="230"
          height="150"
          viewBox="0 0 230 150"
          aria-hidden
        >
          <path
            d="M-6 18C40 30 80 26 120 50S180 100 214 108"
            fill="none"
            stroke="#5b4636"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M70 30C80 50 82 66 78 84M140 66C150 50 170 44 186 46"
            fill="none"
            stroke="#5b4636"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <g fill="#f3a6b6">
            <circle cx="36" cy="24" r="7" />
            <circle cx="78" cy="84" r="7" />
            <circle cx="120" cy="50" r="8" />
            <circle cx="186" cy="46" r="7" />
            <circle cx="214" cy="108" r="8" />
            <circle cx="160" cy="84" r="6" />
          </g>
          <g fill="#f8cdd6">
            <circle cx="46" cy="30" r="5" />
            <circle cx="130" cy="58" r="5" />
            <circle cx="204" cy="100" r="5" />
            <circle cx="88" cy="40" r="5" />
          </g>
          <g fill="#c8323f">
            <circle cx="36" cy="24" r="2" />
            <circle cx="120" cy="50" r="2" />
            <circle cx="214" cy="108" r="2" />
            <circle cx="78" cy="84" r="2" />
          </g>
        </svg>
      )}

      <FlipCard
        className="sk-flip"
        card={card}
        faces={{
          profile: <Front profile={profile} card={card} seal={seal} />,
          stuff: <Back profile={profile} card={card} seal={seal} />,
          reddit: <OnReddit profile={profile} card={card} seal={seal} />,
        }}
      />

      {card.effects && (
        <div className="fx-layer sk-petals" aria-hidden>
          {PETALS.map(([x, size, duration, delay], i) => (
            <svg
              key={i}
              width={size}
              height={size}
              viewBox="0 0 24 24"
              className="sk-petal"
              style={{
                left: `${x}%`,
                animationName: i % 2 ? 'sk-fallL' : 'sk-fallR',
                animationDuration: `${duration}s`,
                animationDelay: `${delay}s`,
              }}
            >
              <path
                d="M12 2C17 6 18 13 12 22C6 13 7 6 12 2z"
                fill={i % 3 ? '#f3a6b6' : '#f8cdd6'}
              />
              <path d="M12 6v12" stroke="#e98ca0" strokeWidth="1" />
            </svg>
          ))}
        </div>
      )}

      <DmPopup card={card} className="sk-dm-pop" />
    </div>
  );
};
