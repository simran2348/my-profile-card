import { useEffect, useRef, useState } from 'react';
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
};

/** Bare file names refer to files in public/audio. */
const resolveSrc = (src: string): string =>
  /^https?:\/\//i.test(src)
    ? src
    : new URL(`audio/${src}`, document.baseURI).toString();

type AudioStatus = { src: string; playing: boolean; progress: number };

/** The card counts as on screen from 60% visible, and off below 25%. */
const SHOWN = 0.6;
const HIDDEN = 0.25;

/**
 * Whether the card is on screen. Inside Reddit's post frame this measures
 * against the visible page, so scrolling the post away turns it off.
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

export const useSong = (song: Song | null): SongState | null => {
  const src = song?.src ?? '';
  const playerRef = useRef<LoopPlayer | null>(null);
  // A song without a file is shown as playing; the button just pauses the animation.
  const [visualPlaying, setVisualPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState<AudioStatus>({
    src: '',
    playing: false,
    progress: 0,
  });
  const onScreen = useOnScreen();
  // Read by listeners that are set up once per song.
  const onScreenRef = useRef(onScreen);
  const mutedRef = useRef(muted);
  /** Set when someone pauses: the song then stays paused until they play it. */
  const userPausedRef = useRef(false);

  useEffect(() => {
    if (!src) return;
    const player = createLoopPlayer(resolveSrc(src), (next) =>
      setStatus({ src, ...next })
    );
    player.setMuted(mutedRef.current);
    playerRef.current = player;
    userPausedRef.current = false;

    const autoplay = () => {
      if (userPausedRef.current || !onScreenRef.current || document.hidden) {
        return;
      }
      void player.play().then((result) => {
        if (result === 'failed') toastFailed();
      });
    };
    // Pause when the app goes to the background, and carry on when it's back.
    const visibility = () => {
      if (document.hidden) player.pause();
      else autoplay();
    };
    // Browsers block sound until someone taps the card, so the first tap
    // anywhere on it starts the music. Buttons marked data-skip-autoplay
    // (play / pause, mute, Edit) are left to do their own thing.
    const firstTap = (event: Event) => {
      if (player.isPlaying() || userPausedRef.current) return;
      const target = event.target;
      if (target instanceof Element && target.closest('[data-skip-autoplay]')) {
        return;
      }
      void player.play().then((result) => {
        if (result === 'failed') toastFailed();
      });
    };

    autoplay();
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('click', firstTap, true);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('click', firstTap, true);
      player.destroy();
      playerRef.current = null;
    };
  }, [src]);

  // Play while the card is on screen; pause when it scrolls away.
  useEffect(() => {
    onScreenRef.current = onScreen;
    const player = playerRef.current;
    if (!player) return;
    if (!onScreen) {
      player.pause();
    } else if (!userPausedRef.current && !document.hidden) {
      void player.play().then((result) => {
        if (result === 'failed') toastFailed();
      });
    }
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
  const toggle = () => {
    const player = playerRef.current;
    if (!player) {
      setVisualPlaying((value) => !value);
      return;
    }
    if (player.isPlaying()) {
      userPausedRef.current = true;
      player.pause();
      return;
    }
    userPausedRef.current = false;
    void player.play().then((result) => {
      if (result === 'blocked') showToast('Tap again to play the song.');
      if (result === 'failed') toastFailed();
    });
  };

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
  };
};
