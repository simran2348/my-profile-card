import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { showToast } from '@devvit/web/client';
import type { Song } from '../../shared/profile';
import { createLoopPlayer, type LoopPlayer } from './loopPlayer';

export type SongState = {
  title: string;
  artist: string;
  playing: boolean;
  /** 0–1 for a real audio file; null when the bar is display only. */
  progress: number | null;
  toggle: () => void;
  /** Accessible name for the play / pause button. */
  label: string;
  /** Only songs with a file can be muted; display-only songs hide the button. */
  canMute: boolean;
  muted: boolean;
  toggleMute: () => void;
  /** For `animation-play-state` on spinning records and equalizers. */
  run: 'running' | 'paused';
  /**
   * Shown in place of the progress line until the song has started:
   * "Tap to play", or "Loading…" while it loads. Empty otherwise.
   */
  hint: string;
  /**
   * For the whole song bar: a tap anywhere on it starts the song. Taps on
   * its own buttons are left to them, and a tap never pauses.
   */
  tapBar: (event: MouseEvent<HTMLElement>) => void;
};

/** Bare file names refer to files in public/audio. */
export const resolveSrc = (src: string): string =>
  /^https?:\/\//i.test(src)
    ? src
    : new URL(`audio/${src}`, document.baseURI).toString();

type AudioStatus = { src: string; playing: boolean; progress: number };

/** The card counts as on screen from 60% visible, and off below 25%. */
const SHOWN = 0.6;
const HIDDEN = 0.25;

/**
 * Whether the card is on screen. Inside Reddit's post frame this measures
 * against the visible page, so scrolling the post away turns it off. Used
 * only to pause the song; it never starts it.
 */
const useOnScreen = (): boolean => {
  const [onScreen, setOnScreen] = useState(
    () => typeof IntersectionObserver !== 'function'
  );
  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const ratio = entries[entries.length - 1]?.intersectionRatio ?? 0;
        if (ratio >= SHOWN) setOnScreen(true);
        else if (ratio < HIDDEN) setOnScreen(false);
      },
      { threshold: [0, HIDDEN, SHOWN, 1] }
    );
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, []);
  return onScreen;
};

const toastFailed = () => showToast('This song can’t be played here.');

/**
 * The card's song. It only ever starts when someone taps the song bar or its
 * play button: never on load, on scrolling into view or on a tap elsewhere on
 * the card. It pauses when the card scrolls away or the app goes to the
 * background, and stays paused until it's tapped again.
 */
export const useSong = (song: Song | null): SongState | null => {
  const src = song?.src ?? '';
  const playerRef = useRef<LoopPlayer | null>(null);
  // A song without a file has no sound; play / pause only runs the animation.
  const [visualPlaying, setVisualPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState<AudioStatus>({
    src: '',
    playing: false,
    progress: 0,
  });
  /** Set from a tap until the song starts (or can't), while it loads. */
  const [loading, setLoading] = useState(false);
  const onScreen = useOnScreen();
  // Read when a new song's player is set up.
  const mutedRef = useRef(muted);

  useEffect(() => {
    if (!src) return;
    const player = createLoopPlayer(resolveSrc(src), (next) =>
      setStatus({ src, ...next })
    );
    player.setMuted(mutedRef.current);
    playerRef.current = player;

    // Pause when the app goes to the background. It doesn't resume by itself.
    const visibility = () => {
      if (document.hidden) player.pause();
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      player.destroy();
      playerRef.current = null;
    };
  }, [src]);

  // Pause when the card scrolls away. It doesn't resume by itself.
  useEffect(() => {
    if (!onScreen) playerRef.current?.pause();
  }, [onScreen]);

  useEffect(() => {
    mutedRef.current = muted;
    playerRef.current?.setMuted(muted);
  }, [muted]);

  if (!song) return null;

  const hasAudio = Boolean(src);
  const playing = hasAudio
    ? status.src === src && status.playing
    : visualPlaying;
  const start = () => {
    const player = playerRef.current;
    if (!player || loading) return;
    setLoading(true);
    void player.play().then((result) => {
      setLoading(false);
      if (playerRef.current !== player) return;
      if (result === 'blocked') showToast('Tap again to play the song.');
      if (result === 'failed') toastFailed();
    });
  };
  const toggle = () => {
    const player = playerRef.current;
    if (!player) {
      setVisualPlaying((value) => !value);
      return;
    }
    if (player.isPlaying()) {
      player.pause();
      return;
    }
    start();
  };
  const tapBar = (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (target instanceof Element && target.closest('button')) return;
    if (playing || !hasAudio) return;
    start();
  };
  const started = status.src === src && status.progress > 0;

  return {
    title: song.title,
    artist: song.artist,
    playing,
    progress: hasAudio ? (status.src === src ? status.progress : 0) : null,
    toggle,
    label: playing ? 'Pause music' : 'Play music',
    canMute: hasAudio,
    muted,
    toggleMute: () => setMuted((value) => !value),
    run: playing ? 'running' : 'paused',
    hint:
      !hasAudio || playing || started
        ? ''
        : loading
          ? 'Loading…'
          : 'Tap to play',
    tapBar,
  };
};
