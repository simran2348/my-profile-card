import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-400-italic.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/chakra-petch/latin-700.css';
import './holo.css';
import { useState } from 'react';
import { Icon, PlayPause, Shape } from '../../card/icons';
import { ENTRY_ICON, PATHS, SHAPES, SOCIAL_ICON } from '../../card/paths';
import { isRedditAvatar, type Banner } from '../../../shared/profile';
import { Avatar, BannerMedia, Facts, Snoo, Tags } from '../../card/parts';
import {
  COMMUNITY_NOUN,
  profileFacts,
  useCard,
  usePager,
  type CardState,
  type Entry,
  type Fact,
} from '../../card/useCard';
import type { SongState } from '../../card/useSong';
import type { ThemeProps } from '../types';

const FOIL = '#e9c46a';
const FLIP_ICON =
  'M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5';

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

type FrontProps = {
  card: CardState;
  roles: string;
  name: string;
  avatar: string;
  banner: Banner | null;
  facts: Fact[];
};

const Front = ({ card, roles, name, avatar, banner, facts }: FrontProps) => (
  <>
    <div className={`ho-art${banner ? ' has-banner' : ''}`}>
      {banner && <BannerMedia banner={banner} className="ho-banner" />}
      {isRedditAvatar(avatar) ? (
        <Snoo className="ho-snoo" src={avatar} />
      ) : (
        <Avatar className="ho-avatar" src={avatar} name={name} />
      )}
      <div
        className="ho-holo"
        style={{ opacity: banner ? 0.22 : 0.4 }}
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
    <div className="ho-strip ellipsis">{roles || name}</div>
    <Facts facts={facts} className="ho-facts" />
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
      {card.rows.items.length === 0 && (
        <p className="ho-empty">Nothing here yet. Flip the card for links.</p>
      )}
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
        <div className="ho-dsub ellipsis">
          {entry.kindLabel} · {entry.sub}
        </div>
      </div>
    </div>
    <div className="ho-live">
      {entry.preview && (
        <img
          className="ho-live-img"
          src={entry.preview}
          alt={`Preview of ${entry.name}`}
        />
      )}
      <div className="ho-live-badge">
        <span />
        LIVE PREVIEW
      </div>
      {!entry.preview && (
        <>
          <div className={`ho-live-icon tint-${entry.kind}`} aria-hidden>
            <Icon d={ENTRY_ICON[entry.kind]} size={24} />
          </div>
          <div className="ho-live-text">
            <div className="ho-live-name ellipsis">{entry.name}</div>
            <div className="ho-live-hint">{entry.hint}</div>
          </div>
        </>
      )}
      <div className="ho-holo" style={{ opacity: 0.3 }} aria-hidden />
    </div>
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

const Back = ({ card, bio }: { card: CardState; bio: string }) => {
  const subs = usePager(card.communities, 2, COMMUNITY_NOUN);
  return (
    <div className="ho-back-face">
      <div className="ho-holo" style={{ opacity: 0.18 }} aria-hidden />
      <div className="ho-label">ABOUT</div>
      <p className="ho-about">{bio || 'Flip me back to see what I make.'}</p>
      {card.socials.all.length > 0 && (
        <>
          <div className="ho-rule" />
          <div className="ho-label ho-label-sm">SOCIALS</div>
          <div className="ho-socials">
            {card.socials.visible.map((social) => (
              <button
                key={social.id}
                className="ho-social"
                aria-label={social.aria}
                title={social.aria}
                onClick={social.open}
              >
                <Icon d={SOCIAL_ICON[social.kind]} size={18} width={2} />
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
        </>
      )}
      {card.communities.length > 0 && (
        <>
          <div className="ho-label ho-label-sm">COMMUNITIES</div>
          <div className="ho-subs">
            {subs.items.map((entry) => (
              <button
                key={entry.id}
                className="ho-sub"
                onClick={() => card.activate(entry)}
              >
                <Icon d={PATHS.sub} size={18} width={2} color={FOIL} />
                <span className="ho-sub-text">
                  <span className="ho-sub-name ellipsis">{entry.name}</span>
                  <span className="ho-sub-desc ellipsis">{entry.sub}</span>
                </span>
                <span className="ho-visit">Visit</span>
              </button>
            ))}
          </div>
          <div className="ho-back-foot">
            <span className="ho-sub-count">{subs.countLabel}</span>
            {subs.hasPager && (
              <div className="ho-pager">
                <button
                  className="ho-pg ho-pg-dark"
                  aria-label="Previous communities"
                  onClick={subs.prev}
                  disabled={subs.atStart}
                >
                  <span>
                    <Icon d={PATHS.left} size={12} width={2.8} />
                  </span>
                </button>
                <button
                  className="ho-pg ho-pg-dark"
                  aria-label="Next communities"
                  onClick={subs.next}
                  disabled={subs.atEnd}
                >
                  <span>
                    <Icon d={PATHS.right} size={12} width={2.8} />
                  </span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
      <div className="ho-glare ho-glare-soft" aria-hidden />
    </div>
  );
};

const Song = ({ song }: { song: SongState }) => (
  <div className="ho-song">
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
    <div className="ho-song-text ellipsis">
      <span className="ho-song-title">{song.title}</span>
      {song.artist && <span className="ho-song-artist"> · {song.artist}</span>}
    </div>
    <button className="ho-play" aria-label={song.label} onClick={song.toggle}>
      <span>
        <PlayPause playing={song.playing} size={12} color="#1d1a14" />
      </span>
    </button>
  </div>
);

export const Holo = ({ profile, mobile }: ThemeProps) => {
  const card = useCard(profile, { linksTab: false, socialPageSize: 4 });
  const [flipped, setFlipped] = useState(false);
  const kinds = new Set(profile.items.map((item) => item.kind));
  const roles = [
    profile.status ||
      [
        kinds.has('app') && 'Developer',
        kinds.has('game') && 'Game maker',
        kinds.has('tool') && 'Toolsmith',
      ]
        .filter(Boolean)
        .join(' · '),
    profile.username && `u/${profile.username}`,
  ]
    .filter(Boolean)
    .join(' · ');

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

      <div className="ho-stage">
        <div className="ho-sway">
          <div
            className="ho-flipper"
            style={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}
          >
            <div className="ho-face" aria-hidden={flipped} inert={flipped}>
              <div className="ho-front">
                <div className="ho-head">
                  <div className="ho-name ellipsis">{profile.displayName}</div>
                  <span className="ho-pill">DEV</span>
                </div>
                {card.detail ? (
                  <Detail entry={card.detail} card={card} />
                ) : (
                  <Front
                    card={card}
                    roles={roles}
                    name={profile.displayName}
                    avatar={profile.avatar}
                    banner={profile.banner}
                    facts={profileFacts(profile)}
                  />
                )}
              </div>
              <div className="ho-glare" aria-hidden />
            </div>
            <div
              className="ho-face ho-face-back"
              aria-hidden={!flipped}
              inert={!flipped}
            >
              <Back card={card} bio={profile.bio} />
            </div>
          </div>
        </div>
      </div>

      <div className="ho-controls">
        <button
          className="ho-flip"
          onClick={() => setFlipped((value) => !value)}
        >
          <Icon d={FLIP_ICON} size={16} color="#1d1a14" />
          {flipped ? 'Show front' : 'Flip card'}
        </button>
        {card.song && <Song song={card.song} />}
      </div>
    </div>
  );
};
