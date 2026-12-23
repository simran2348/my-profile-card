import { useEffect, useState, type ReactNode } from 'react';

/** Every board is 512 design pixels tall, the tallest a Reddit post can be. */
const HEIGHT = 512;
/** Boards narrower than this use the phone layout. */
const MOBILE_BELOW = 560;
/** The narrowest board the phone layout fits in; narrower posts scale it down. */
const MIN_WIDTH = 340;
/** Wider posts show the theme's plain background colour at the sides. */
const MAX_WIDTH = 900;

const readSize = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

/** Works out the board's size in design pixels and how much to scale it. */
const fitBoard = (viewWidth: number, viewHeight: number) => {
  // Fill the post's height, and let the board's width follow the post's width.
  let scale = Math.min(1.25, Math.max(0.4, viewHeight / HEIGHT));
  let width = viewWidth / scale;
  if (width < MIN_WIDTH) {
    scale = viewWidth / MIN_WIDTH;
    width = MIN_WIDTH;
  }
  width = Math.floor(Math.min(width, MAX_WIDTH));
  return { width, height: HEIGHT, scale, mobile: width < MOBILE_BELOW };
};

/**
 * Scales the board to fill the post's height. The board's width varies with
 * the post, so themes lay out to the board's width; below 560 design pixels
 * they switch to their phone layout.
 */
export const Stage = ({
  background,
  children,
}: {
  background: string;
  children: (mobile: boolean) => ReactNode;
}) => {
  const [size, setSize] = useState(readSize);

  useEffect(() => {
    const update = () => setSize(readSize());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const board = fitBoard(size.width, size.height);

  return (
    <div className="stage" style={{ background }}>
      <div
        className="stage-board"
        style={{
          width: board.width,
          height: board.height,
          transform: `translate(-50%, -50%) scale(${board.scale})`,
        }}
      >
        {children(board.mobile)}
      </div>
    </div>
  );
};
