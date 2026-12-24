import { useId, type CSSProperties } from 'react';
import type { SocialKind } from '../../shared/profile';
import { BRAND, PATHS, SHAPES } from './paths';

type IconProps = {
  d: string;
  size?: number;
  color?: string;
  width?: number;
  className?: string;
  style?: CSSProperties;
  label?: string;
};

/** A stroked 24×24 icon. Decorative unless a label is given. */
export const Icon = ({
  d,
  size = 16,
  color = 'currentColor',
  width = 2.2,
  className,
  style,
  label,
}: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={style}
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
  >
    <path d={d} />
  </svg>
);

/** A filled 24×24 shape (particles, play / pause). Always decorative. */
export const Shape = ({
  d,
  size = 16,
  color = 'currentColor',
  className,
  style,
}: Omit<IconProps, 'width' | 'label'>) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className={className}
    style={style}
    aria-hidden
  >
    <path d={d} fill={color} />
  </svg>
);

export const PlayPause = ({
  playing,
  size = 14,
  color = 'currentColor',
}: {
  playing: boolean;
  size?: number;
  color?: string;
}) => (
  <Shape d={playing ? SHAPES.pause : SHAPES.play} size={size} color={color} />
);

/** Instagram's gradient, from yellow at the bottom left round to violet. */
const INSTAGRAM_STOPS = [
  ['0', '#ffd600'],
  ['0.25', '#ff7a00'],
  ['0.5', '#ff0069'],
  ['0.75', '#d300c5'],
  ['1', '#7638fa'],
] as const;

/**
 * A social site's own logo in its brand colours. Black-or-white logos
 * (GitHub, X, TikTok) use the theme's ink: --brand-ink, else the text colour.
 * Websites keep the theme-coloured globe. Always decorative.
 */
export const SocialIcon = ({
  kind,
  size = 18,
}: {
  kind: SocialKind;
  size?: number;
}) => {
  const gradientId = `brand${useId().replace(/[^\w-]/g, '')}`;
  if (kind === 'website') {
    return <Icon d={PATHS.web} size={size} width={2} className="brand" />;
  }
  const brand = BRAND[kind];
  const logo =
    kind === 'tiktok' ? (
      // TikTok's cyan and red edges sit up-left and down-right of the note.
      <g transform="translate(1.2 1.2) scale(0.9)">
        <path d={brand.d} fill="#25f4ee" transform="translate(-0.9 -0.9)" />
        <path d={brand.d} fill="#fe2c55" transform="translate(0.9 0.9)" />
        <path d={brand.d} className="brand-ink" />
      </g>
    ) : brand.color === null ? (
      <path d={brand.d} className="brand-ink" />
    ) : (
      <path
        d={brand.d}
        fill={kind === 'instagram' ? `url(#${gradientId})` : brand.color}
      />
    );
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="brand"
      aria-hidden
    >
      {kind === 'instagram' && (
        <defs>
          <radialGradient id={gradientId} cx="0.2" cy="1" r="1.25">
            {INSTAGRAM_STOPS.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </radialGradient>
        </defs>
      )}
      {brand.inner && <path d={brand.inner.d} fill={brand.inner.color} />}
      {logo}
    </svg>
  );
};
