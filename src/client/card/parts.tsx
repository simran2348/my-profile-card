import type { Banner } from '../../shared/profile';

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

/** Small pills for pronouns, age and gender; nothing when none are set. */
export const Facts = ({
  facts,
  className,
}: {
  facts: string[];
  className: string;
}) =>
  facts.length > 0 ? (
    <span className={className}>
      {facts.map((fact) => (
        <span key={fact}>{fact}</span>
      ))}
    </span>
  ) : null;
