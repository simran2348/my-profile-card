// Plays a song on a loop without a hard cut. The file is decoded once with
// Web Audio. Over the last few seconds the volume fades down to silence, and
// the song then starts again from the beginning, timed to the sample. Fades
// use gain nodes because iPhones ignore an audio element's own volume.

/** How long the ending fades out before the song starts again, in seconds. */
const LOOP_FADE = 3;
/** Fade-in when playback starts or resumes, so it never starts with a click. */
const START_FADE = 0.6;
/** Fade-out when paused. */
const STOP_FADE = 0.3;
/** Fade for mute and unmute. */
const MUTE_FADE = 0.15;
/** How long to wait for the browser to allow sound, in ms. */
const UNLOCK_WAIT = 400;
/** How early the next loop is scheduled, in seconds. */
const LOOKAHEAD = 1.5;

export type LoopStatus = { playing: boolean; progress: number };

/**
 * `blocked`: the browser won't allow sound until someone taps the card.
 * `failed`: the file couldn't be loaded or decoded.
 * `cancelled`: paused (or played again) before the song finished loading.
 */
export type PlayResult = 'playing' | 'blocked' | 'failed' | 'cancelled';

export type LoopPlayer = {
  play: () => Promise<PlayResult>;
  pause: () => void;
  setMuted: (muted: boolean) => void;
  isPlaying: () => boolean;
  destroy: () => void;
};

type Voice = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  /** The context time this copy starts, and where in the song it starts. */
  at: number;
  offset: number;
};

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// A function, so TypeScript doesn't carry a narrowed state across an await.
const isRunning = (context: AudioContext) => context.state === 'running';

/** How long the ending fades out for a song this long. */
const fadeFor = (duration: number) => Math.min(LOOP_FADE, duration / 8);

/** Moves a gain to `to` over `seconds`, from wherever it is now. */
const rampTo = (
  context: AudioContext,
  gain: GainNode,
  to: number,
  seconds: number
) => {
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(to, now + seconds);
};

export const createLoopPlayer = (
  url: string,
  onStatus: (status: LoopStatus) => void
): LoopPlayer => {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let loading: Promise<AudioBuffer | null> | null = null;
  let duration = 0;
  let voices: Voice[] = [];
  let playing = false;
  let muted = false;
  let destroyed = false;
  /** Where to resume, in seconds into the song. */
  let resumeAt = 0;
  /** Bumped by every play and pause, so a slow load can't start a paused song. */
  let request = 0;
  let loopTimer: ReturnType<typeof setTimeout> | undefined;
  let ticker: ReturnType<typeof setInterval> | undefined;

  const ensureContext = (): AudioContext | null => {
    if (context) return context;
    if (typeof AudioContext !== 'function') return null;
    try {
      // iPhones: play even with the silent switch on, like a video does.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(context.destination);
    } catch {
      context = null;
      master = null;
    }
    return context;
  };

  const load = (ctx: AudioContext): Promise<AudioBuffer | null> => {
    loading ??= fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .catch(() => {
        loading = null;
        return null;
      });
    return loading;
  };

  /** Seconds into the song right now. */
  const position = (): number => {
    if (!context || !duration) return resumeAt;
    const now = context.currentTime;
    const started = voices.filter((voice) => voice.at <= now);
    const voice = started[started.length - 1];
    if (!voice) return resumeAt;
    return (voice.offset + now - voice.at) % duration;
  };

  const report = () =>
    onStatus({ playing, progress: duration ? position() / duration : 0 });

  /**
   * Starts a copy of the song at context time `at`, `offset` seconds in. It
   * fades to silence over its last few seconds, and the next copy starts
   * from the beginning the moment it ends.
   */
  const startVoice = (
    song: AudioBuffer,
    at: number,
    offset: number,
    fadeIn: number
  ) => {
    if (!context || !master) return;
    const source = context.createBufferSource();
    source.buffer = song;
    const gain = context.createGain();
    source.connect(gain);
    gain.connect(master);

    const end = at + song.duration - offset;
    const fadeOutAt = end - fadeFor(song.duration);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + fadeIn);
    gain.gain.setValueAtTime(1, fadeOutAt);
    gain.gain.linearRampToValueAtTime(0, end);
    source.start(at, offset);

    const voice: Voice = { source, gain, at, offset };
    voices.push(voice);
    source.onended = () => {
      voices = voices.filter((entry) => entry !== voice);
      source.disconnect();
      gain.disconnect();
    };

    // Schedule the restart a little early, timed to start exactly at `end`.
    const delay = (end - context.currentTime - LOOKAHEAD) * 1000;
    loopTimer = setTimeout(
      () => {
        if (playing) startVoice(song, end, 0, START_FADE);
      },
      Math.max(0, delay)
    );
  };

  const play = async (): Promise<PlayResult> => {
    if (playing) return 'playing';
    request += 1;
    const id = request;
    // Create and resume the context before any await, so a tap that called
    // this still counts as permission to play sound.
    const ctx = ensureContext();
    if (!ctx) return 'failed';
    if (!isRunning(ctx)) {
      await Promise.race([
        ctx.resume().catch(() => undefined),
        wait(UNLOCK_WAIT),
      ]);
      if (!isRunning(ctx)) return 'blocked';
    }
    const song = await load(ctx);
    if (id !== request || destroyed) return 'cancelled';
    if (!song) return 'failed';

    duration = song.duration;
    // Too close to the end to fade in and back out: start from the top.
    const room = song.duration - fadeFor(song.duration) - START_FADE - 0.5;
    const offset = resumeAt < room ? resumeAt : 0;
    playing = true;
    startVoice(song, ctx.currentTime + 0.05, offset, START_FADE);
    ticker = setInterval(report, 250);
    report();
    return 'playing';
  };

  const pause = () => {
    request += 1;
    if (!playing) return;
    resumeAt = position();
    playing = false;
    clearTimeout(loopTimer);
    clearInterval(ticker);
    if (context) {
      const stopAt = context.currentTime + STOP_FADE;
      for (const { source, gain } of voices) {
        rampTo(context, gain, 0, STOP_FADE);
        try {
          source.stop(stopAt);
        } catch {
          // Already stopped.
        }
      }
    }
    voices = [];
    report();
  };

  const setMuted = (value: boolean) => {
    muted = value;
    if (context && master) rampTo(context, master, value ? 0 : 1, MUTE_FADE);
  };

  const destroy = () => {
    pause();
    destroyed = true;
    const ctx = context;
    context = null;
    master = null;
    // After the pause fade-out, so the sound doesn't cut off with a click.
    if (ctx) {
      setTimeout(
        () => void ctx.close().catch(() => undefined),
        STOP_FADE * 1000 + 50
      );
    }
  };

  return { play, pause, setMuted, isPlaying: () => playing, destroy };
};
