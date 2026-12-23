import type { ReactNode } from 'react';
import type { Banner } from '../../shared/profile';
import { Icon } from './icons';
import { FACT_ICON } from './paths';
import type { Fact, FactKind } from './useCard';

/** A Reddit avatar, shown whole with no frame. Its size comes from `className`. */
export const Snoo = ({
  src,
  className,
}: {
  src: string;
  className: string;
}) => (
  <img className={`snoo ${className}`} src={src} alt="" draggable={false} />
);

/**
 * An item's tags on one row. A tag that does not fit drops out of sight
 * whole, and one too long for the row ends in "…". The row's height comes
 * from `className`, and should match one tag.
 */
export const Tags = ({
  tags,
  className,
  tagClassName,
}: {
  tags: string[];
  className: string;
  tagClassName: string;
}) => (
  <div className={`tag-row ${className}`}>
    {tags.map((tag, i) => (
      <span key={`${i}-${tag}`} className={tagClassName}>
        {tag}
      </span>
    ))}
  </div>
);

/** The avatar picture, or the first letter of the name when there is none. */
export const Avatar = ({
  src,
  name,
  className,
}: {
  src: string;
  name: string;
  className: string;
}) =>
  src ? (
    <img className={className} src={src} alt="" draggable={false} />
  ) : (
    <span className={className} aria-hidden>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );

/** Equalizer bars; `count` bars with staggered timing. */
export const Eq = ({
  run,
  className,
  count = 3,
}: {
  run: 'running' | 'paused';
  className: string;
  count?: number;
}) => (
  <span className={className} aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <span
        key={i}
        style={{ animationDelay: `${-i * 0.3}s`, animationPlayState: run }}
      />
    ))}
  </span>
);

/** Bare file names refer to files in public/banners. */
const videoSrc = (src: string): string =>
  /^https?:\/\//i.test(src)
    ? src
    : new URL(`banners/${src}`, document.baseURI).toString();

const stillMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The owner's banner, covering its box. Videos play muted on a loop (and stay
 * still for people who ask for reduced motion).
 */
export const BannerMedia = ({
  banner,
  className,
}: {
  banner: Banner;
  className: string;
}) =>
  banner.kind === 'video' ? (
    <video
      className={className}
      src={videoSrc(banner.src)}
      autoPlay={!stillMotion()}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden
    />
  ) : (
    <img className={className} src={banner.src} alt="" draggable={false} />
  );

/**
 * Pronouns, age and gender as badges; nothing when none are set. Each badge
 * has a `fact-<kind>` class for its colour, and an icon unless `icon` returns
 * null.
 */
export const Facts = ({
  facts,
  className,
  icon,
}: {
  facts: Fact[];
  className: string;
  icon?: (kind: FactKind) => ReactNode;
}) =>
  facts.length > 0 ? (
    <span className={className}>
      {facts.map((fact) => (
        <span
          key={fact.kind}
          className={`fact-${fact.kind}`}
          title={`${fact.title}: ${fact.value}`}
        >
          {icon ? (
            icon(fact.kind)
          ) : (
            <Icon d={FACT_ICON[fact.kind]} size={11} width={2.4} />
          )}
          <span>{fact.label}</span>
        </span>
      ))}
    </span>
  ) : null;
