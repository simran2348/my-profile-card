import type { CSSProperties } from 'react';
import { SHAPES } from './paths';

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
