import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-400-italic.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/chakra-petch/latin-700.css';
import './holo.css';
import type { ReactNode } from 'react';
import { Icon, PlayPause, Shape, SocialIcon } from '../../card/icons';
import { ENTRY_ICON, PATHS, SHAPES } from '../../card/paths';
import { isRedditAvatar, type Profile } from '../../../shared/profile';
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

const FOIL = '#e9c46a';

// [left %, top, size, duration, delay, colour]
const SPARKS: ReadonlyArray<
  readonly [number, number, number, number, number, string]
> = [
  [9, 70, 18, 2.6, 0, FOIL],
  [17, 190, 12, 2.2, -0.7, '#ffffff'],
  [7, 320, 16, 3, -1.4, '#f2a7c3'],
  [19, 420, 10, 2.4, -0.3, FOIL],
  [81, 60, 14, 2.8, -1, '#ffffff'],
  [87, 170, 18, 2.4, -0.2, FOIL],
  [78, 300, 10, 2, -1.2, '#8fd3c8'],
  [89, 410, 16, 3.2, -0.5, FOIL],
  [3, 20, 10, 2.2, -1.6, '#ffffff'],
  [94, 470, 12, 2.6, -0.9, '#f2a7c3'],
];

const List = ({ card }: { card: CardState }) => (
  <>
    <div
      className="ho-tabs"
      role="tablist"
      style={{
        gridTemplateColumns: `repeat(${card.tabs.length}, minmax(0, 1fr))`,
      }}
    >
      {card.tabs.map((tab) => (
        <button
          key={tab.id}
          className="ho-tab"
          role="tab"
          aria-selected={tab.active}
          onClick={tab.select}
        >
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
    <div className="ho-moves">
      {card.rows.items.map((entry) => (
        <button
          key={entry.id}
          className="ho-move"
          onClick={() => card.openEntry(entry)}
        >
          <span className={`ho-move-icon tint-${entry.kind}`} aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} size={14} width={2.6} />
          </span>
          <span className="ho-move-text">
            <span className="ho-move-name ellipsis">{entry.name}</span>
            <span className="ho-move-sub ellipsis">{entry.sub}</span>
          </span>
          <span className="ho-move-kind">{entry.kindLabel.toUpperCase()}</span>
        </button>
      ))}
    </div>
    <div className="ho-foot">
      <span className="ho-count">{card.rows.countLabel}</span>
      {card.rows.hasPager && (
        <div className="ho-pager">
          <button
            className="ho-pg"
            aria-label="Previous page"
            onClick={card.rows.prev}
            disabled={card.rows.atStart}
          >
            <span>
              <Icon d={PATHS.left} size={12} width={2.8} />
            </span>
          </button>
          <span className="ho-pg-label">
            {card.rows.pageLabel.replace(' / ', '/')}
          </span>
          <button
            className="ho-pg"
            aria-label="Next page"
            onClick={card.rows.next}
            disabled={card.rows.atEnd}
          >
            <span>
              <Icon d={PATHS.right} size={12} width={2.8} />
            </span>
          </button>
        </div>
      )}
    </div>
  </>
);

const Detail = ({ entry, card }: { entry: Entry; card: CardState }) => (
  <>
    <div className="ho-dhead">
      <button className="ho-back" aria-label="Back to list" onClick={card.back}>
        <span>
          <Icon d={PATHS.left} size={14} width={2.6} />
        </span>
      </button>
      <div className="ho-dtitle">
        <div className="ho-dname ellipsis">{entry.name}</div>
        <div className="ho-dsub ellipsis">{entry.kindLabel}</div>
      </div>
    </div>
    {entry.preview && (
      <>
        <div className="ho-sec-head">
          <span className="ho-label">PREVIEW</span>
        </div>
        <div className="ho-live">
          <PreviewMedia src={entry.preview} name={entry.name} />
          <div className="ho-holo" style={{ opacity: 0.3 }} aria-hidden />
        </div>
      </>
    )}
    <p className="ho-ddesc clamp-2">{entry.desc}</p>
    {entry.tags.length > 0 && (
      <Tags
        tags={entry.tags.slice(0, 3)}
        className="ho-tags"
        tagClassName="ho-tag"
      />
    )}
    <button
      className="ho-cta"
      onClick={() => card.activate(entry)}
      disabled={!entry.url}
    >
      {entry.cta}
    </button>
  </>
);

const Song = ({ song }: { song: SongState }) => (
  <div
    className={song.playing ? 'ho-song' : 'ho-song song-tap'}
    onClick={song.tapBar}
  >
    <svg
      className="ho-disc"
      width="30"
      height="30"
      viewBox="0 0 32 32"
      style={{ animationPlayState: song.run }}
      aria-hidden
    >
      <circle cx="16" cy="16" r="15" fill="#0c0b10" />
      <circle
        cx="16"
        cy="16"
        r="11"
        fill="none"
        stroke="#3a3443"
        strokeWidth="1"
      />
      <circle cx="16" cy="16" r="5" fill={FOIL} />
      <circle cx="16" cy="16" r="1.5" fill="#0c0b10" />
    </svg>
    <div className="ho-song-text">
      <div className="ellipsis">
        <span className="ho-song-title">{song.title}</span>
        {song.artist && (
          <span className="ho-song-artist"> · {song.artist}</span>
        )}
      </div>
      {song.hint ? (
        <div className="song-hint ho-hint">{song.hint}</div>
      ) : (
        <div className="ho-prog" aria-hidden>
          <div
            className={progressClass(song, '')}
            style={progressStyle(song)}
          />
        </div>
      )}
    </div>
    <MuteButton song={song} className="ho-mute" />
    <button className="ho-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} size={12} color="#1d1a14" />
      </span>
    </button>
  </div>
);

const Front = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <div className="ho-face">
    <div className="ho-front">
      <div className="ho-head">
        <div className="ho-name ellipsis">{profile.displayName}</div>
        <Shape
          d={SHAPES.sparkle}
          size={14}
          color={FOIL}
          className="ho-rarity"
        />
      </div>
      <div className={`ho-art${profile.banner ? ' has-banner' : ''}`}>
        {profile.banner && (
          <BannerMedia banner={profile.banner} className="ho-banner" />
        )}
        {isRedditAvatar(profile.avatar) ? (
          <Snoo className="ho-snoo" src={profile.avatar} />
        ) : (
          <Avatar
            className="ho-avatar"
            src={profile.avatar}
            name={profile.displayName}
          />
        )}
        <div
          className="ho-holo"
          style={{ opacity: profile.banner ? 0.22 : 0.4 }}
          aria-hidden
        />
        <Shape
          d={SHAPES.sparkle}
          size={14}
          color="#ffffff"
          className="ho-spark"
          style={{ left: 40, top: 18 }}
        />
        <Shape
          d={SHAPES.sparkle}
          size={10}
          color="#ffd166"
          className="ho-spark"
          style={{ right: 44, top: 60, animationDelay: '-.8s' }}
        />
      </div>
      {profile.status && (
        <div className="ho-strip">
          <div className="ho-status clamp-2">{profile.status}</div>
        </div>
      )}
      <Facts facts={profileFacts(profile)} className="ho-facts" />
      {profile.bio && (
        <p className="ho-flavor" aria-label="About me">
          <span className="clamp-2">{profile.bio}</span>
        </p>
      )}
      <Gallery card={card} className="ho-gallery" />
      <Hobbies card={card} className="ho-hobbies" />
      {card.socials.all.length > 0 && (
        <div className="ho-socials">
          {card.socials.visible.map((social) => (
            <button
              key={social.id}
              disabled={social.placeholder}
              data-placeholder={social.placeholder || undefined}
              className="ho-social"
              aria-label={social.aria}
              title={social.aria}
              onClick={social.open}
            >
              <SocialIcon kind={social.kind} size={17} />
            </button>
          ))}
          {card.socials.hasMore && (
            <button
              className="ho-more"
              aria-label={card.socials.moreAria}
              onClick={card.socials.cycle}
            >
              {card.socials.moreLabel}
            </button>
          )}
        </div>
      )}
      {card.song && <Song song={card.song} />}
      <div className="ho-footer">
        <DmButton card={card} className="ho-dm" />
        <FaceButtons card={card} face="profile" className="ho-flip-btn" />
      </div>
    </div>
    <div className="ho-glare" aria-hidden />
  </div>
);

/** The apps face and the Reddit face: a holo band with whose card it is, then `children`. */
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
  <div className="ho-face">
    <div className={`ho-front is-${face}`}>
      <div className="ho-emblem">
        <div className="ho-holo" style={{ opacity: 0.22 }} aria-hidden />
        <Avatar
          className="ho-emblem-av"
          src={profile.avatar}
          name={profile.displayName}
        />
        <div className="ho-emblem-text">
          <div className="ho-name ho-name-back ellipsis">
            {profile.displayName}
          </div>
          <div className="ho-emblem-sub ellipsis">{label}</div>
        </div>
      </div>
      {children}
      <div className="ho-footer">
        <FaceButtons card={card} face={face} className="ho-flip-btn" />
      </div>
    </div>
    <div className="ho-glare ho-glare-soft" aria-hidden />
  </div>
);

const Back = ({ profile, card }: { profile: Profile; card: CardState }) => (
  <Side profile={profile} card={card} face="stuff" label={card.backLabel}>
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
      <span className="ho-on-reddit">
        <RedditMark size={12} />
        On Reddit
      </span>
    }
  >
    <RedditStatsPanel card={card} className="ho-stats" title="Redditor since" />
    {card.communities.items.length > 0 && (
      <section className="ho-mods" aria-label="Communities I moderate">
        <div className="ho-sec-head">
          <span className="ho-label">COMMUNITIES I MODERATE</span>
          <MiniPager
            pager={card.communities}
            noun="communities"
            className="ho-mini"
          />
        </div>
        <CommunityTiles
          card={card}
          className="ho-tiles"
          fallback={<Icon d={PATHS.sub} size={20} width={2.4} />}
        />
      </section>
    )}
  </Side>
);

export const Holo = ({ profile, mobile, control }: ThemeProps) => {
  const card = useCard(profile, { pageSize: 4, socialPageSize: 5, control });

  return (
    <div className={`card-board ho${mobile ? ' is-mobile' : ''}`}>
      {card.effects && (
        <div className="fx-layer" aria-hidden>
          <div className="ho-rays" />
          {SPARKS.map(([x, y, size, duration, delay, color], i) => (
            <Shape
              key={i}
              d={SHAPES.sparkle}
              size={size}
              color={color}
              className="ho-spark"
              style={{
                left: `${x}%`,
                top: y,
                animationDuration: `${duration}s`,
                animationDelay: `${delay}s`,
              }}
            />
          ))}
        </div>
      )}

      <FlipCard
        className="ho-card"
        card={card}
        faces={{
          profile: <Front profile={profile} card={card} />,
          stuff: <Back profile={profile} card={card} />,
          reddit: <OnReddit profile={profile} card={card} />,
        }}
      />

      <DmPopup card={card} className="ho-dm-pop" />
    </div>
  );
};
