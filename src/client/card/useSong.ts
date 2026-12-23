import { useEffect, useRef, useState } from 'react';
import { showToast } from '@devvit/web/client';
import type { Song } from '../../shared/profile';

export type SongState = {
  title: string;
  artist: string;
  playing: boolean;
  /** 0–1 for a real audio file; null when the bar is display only. */
  progress: number | null;
  toggle: () => void;
  /** Accessible name for the play / pause button. */
  label: string;
  /** For `animation-play-state` on spinning records and equalizers. */
  run: 'running' | 'paused';
};

/** Bare file names refer to files in public/audio. */
const resolveSrc = (src: string): string =>
  /^https?:\/\//i.test(src)
    ? src
    : new URL(`audio/${src}`, document.baseURI).toString();

type AudioStatus = { src: string; playing: boolean; progress: number };

export const useSong = (song: Song | null): SongState | null => {
  const src = song?.src ?? '';
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // A song without a file is shown as playing; the button just pauses the animation.
  const [visualPlaying, setVisualPlaying] = useState(true);
  const [status, setStatus] = useState<AudioStatus>({
    src: '',
    playing: false,
    progress: 0,
  });

  useEffect(() => {
    if (!src) return;
    const audio = new Audio(resolveSrc(src));
    audio.loop = true;
    audio.preload = 'none';
    const update = () =>
      setStatus({
        src,
        playing: !audio.paused,
        progress: audio.duration ? audio.currentTime / audio.duration : 0,
      });
    const failed = () => {
      update();
      showToast('This song can’t be played here.');
    };
    // Stop the music when the post scrolls away or the app goes to the background.
    const hidden = () => {
      if (document.hidden) audio.pause();
    };
    audio.addEventListener('play', update);
    audio.addEventListener('pause', update);
    audio.addEventListener('timeupdate', update);
    audio.addEventListener('error', failed);
    document.addEventListener('visibilitychange', hidden);
    audioRef.current = audio;
    return () => {
      audio.removeEventListener('play', update);
      audio.removeEventListener('pause', update);
      audio.removeEventListener('timeupdate', update);
      audio.removeEventListener('error', failed);
      document.removeEventListener('visibilitychange', hidden);
      audio.pause();
      audioRef.current = null;
    };
  }, [src]);

  if (!song) return null;

  const hasAudio = Boolean(src);
  const playing = hasAudio
    ? status.src === src && status.playing
    : visualPlaying;
  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) {
      setVisualPlaying((value) => !value);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => showToast('Tap again to play the song.'));
    } else {
      audio.pause();
    }
  };

  return {
    title: song.title,
    artist: song.artist,
    playing,
    progress: hasAudio ? (status.src === src ? status.progress : 0) : null,
    toggle,
    label: playing ? 'Pause music' : 'Play music',
    run: playing ? 'running' : 'paused',
  };
};
