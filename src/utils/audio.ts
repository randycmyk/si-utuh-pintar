export type SfxType =
  | 'click'
  | 'step'
  | 'coin'
  | 'correct'
  | 'wrong'
  | 'evolve'
  | 'bridge'
  | 'victory';

class AudioManager {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private step = 0;
  private started = false;
  private bgmVol = 0.45;
  private sfxVol = 0.75;
  private activeChecker: () => boolean = () => false;

  init(bgmVol: number, sfxVol: number, isActivePlaying: () => boolean): void {
    this.bgmVol = bgmVol;
    this.sfxVol = sfxVol;
    this.activeChecker = isActivePlaying;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.started) {
      this.ctx = new AudioCtx();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmVol * 0.22;
      this.sfxGain.gain.value = this.sfxVol * 0.45;
      this.bgmGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.started = true;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.restoreBgmGain();
    this.startFocusBGM();
  }

  setBgmVol(v: number): void {
    this.bgmVol = v;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(v * 0.22, this.ctx.currentTime, 0.05);
    }
  }

  setSfxVol(v: number): void {
    this.sfxVol = v;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(v * 0.45, this.ctx.currentTime, 0.05);
    }
  }

  startFocusBGM(): void {
    this.stopFocusBGM(false);
    const melody = [
      261.63, 329.63, 392.0, 329.63, 440.0, 392.0, 329.63, 293.66, 261.63, 293.66, 329.63, 392.0,
      523.25, 440.0, 392.0, 329.63,
    ];
    const bass = [130.81, 130.81, 174.61, 174.61, 196.0, 196.0, 164.81, 146.83];

    this.bgmTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        !this.bgmGain ||
        this.ctx.state !== 'running' ||
        !this.activeChecker() ||
        this.bgmVol <= 0.01
      ) {
        return;
      }
      const now = this.ctx.currentTime;
      const note = melody[this.step % melody.length];

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.32, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      osc.connect(env);
      env.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.5);

      if (this.step % 2 === 0) {
        const bOsc = this.ctx.createOscillator();
        const bEnv = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bass[(this.step / 2) % bass.length], now);
        bEnv.gain.setValueAtTime(0.0001, now);
        bEnv.gain.exponentialRampToValueAtTime(0.28, now + 0.08);
        bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
        bOsc.connect(bEnv);
        bEnv.connect(this.bgmGain);
        bOsc.start(now);
        bOsc.stop(now + 0.95);
      }
      this.step++;
    }, 520);
  }

  stopFocusBGM(mute = true): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (mute && this.bgmGain && this.ctx) {
      try {
        this.bgmGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
      } catch {
        // ignore
      }
    }
  }

  restoreBgmGain(): void {
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.bgmVol * 0.22, this.ctx.currentTime, 0.05);
    }
  }

  playSFX(type: SfxType): void {
    if (!this.ctx || !this.sfxGain || this.sfxVol <= 0.01) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    const ctx = this.ctx;
    const sfxGain = this.sfxGain;

    const tone = (
      freq: number,
      dur: number,
      wave: OscillatorType = 'sine',
      delay = 0,
      vol = 0.4,
    ) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      env.gain.setValueAtTime(0.001, now + delay);
      env.gain.exponentialRampToValueAtTime(vol, now + delay + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(env);
      env.connect(sfxGain);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    if (type === 'click') {
      tone(620, 0.06, 'triangle', 0, 0.25);
    } else if (type === 'step') {
      tone(140 + Math.random() * 35, 0.045, 'triangle', 0, 0.12);
    } else if (type === 'coin') {
      tone(987.77, 0.09, 'sine', 0, 0.35);
      tone(1318.51, 0.22, 'sine', 0.08, 0.4);
    } else if (type === 'correct') {
      tone(523.25, 0.1, 'triangle', 0, 0.35);
      tone(659.25, 0.1, 'triangle', 0.09, 0.35);
      tone(783.99, 0.22, 'triangle', 0.18, 0.4);
    } else if (type === 'wrong') {
      tone(220, 0.14, 'sawtooth', 0, 0.22);
      tone(175, 0.22, 'sawtooth', 0.12, 0.22);
    } else if (type === 'evolve') {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone(f, 0.22, 'triangle', i * 0.08, 0.42),
      );
    } else if (type === 'bridge') {
      [392, 493.88, 587.33, 783.99].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.1, 0.4));
    } else if (type === 'victory') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone(f, 0.25, 'triangle', i * 0.11, 0.45),
      );
    }
  }
}

export type VoiceProfileId =
  | 'female'
  | 'adult_male'
  | 'robot'
  | 'until_playful'
  | 'kenzo'
  | 'default';

export interface SpeakOptions {
  /**
   * Only set to true when the user explicitly requests interruption
   * (e.g., Replay button, manual rank/question switch). Defaults to false
   * so ongoing praise/feedback is never cut off.
   */
  interrupt?: boolean;
  /**
   * Character voice persona tuning (browser voice selection, pitch & rate).
   */
  voiceProfile?: VoiceProfileId;
  /**
   * Invoked once after the utterance finishes (utterance.onend + postEndDelayMs)
   * or when the safety fallback timer elapses. Not invoked if aborted via stop().
   */
  onComplete?: () => void;
  /** Silence gap in ms after utterance.onend before calling onComplete. Default: 0. */
  postEndDelayMs?: number;
  /** Maximum safety timeout in ms in case browser TTS is muted, unsupported, or stalls. Default: 4500. */
  fallbackTimeoutMs?: number;
}

const FEMALE_VOICE_RE =
  /female|woman|samantha|victoria|karen|tessa|moira|fiona|zira|jenny|aria|sara|emma|sonia|libby|natasha|kate|ava|allison|susan|heera|hazel|google uk english female/i;
const MALE_VOICE_RE =
  /\bmale\b|man\b|daniel|alex|fred|david|mark|guy|ryan|andrew|brian|george|thomas|oliver|arthur|aaron|james|richard|rishi|google uk english male/i;

function pickVoiceForProfile(
  voices: SpeechSynthesisVoice[],
  lang: 'en-US' | 'id-ID',
  profile: VoiceProfileId,
): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined;
  const prefix = lang.slice(0, 2).toLowerCase();
  const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = langVoices.length > 0 ? langVoices : voices;

  if (profile === 'female') {
    const fem = pool.find((v) => FEMALE_VOICE_RE.test(v.name) && !/\bmale\b/i.test(v.name));
    if (fem) return fem;
  } else if (profile === 'adult_male') {
    const male = pool.find((v) => MALE_VOICE_RE.test(v.name) && !/female/i.test(v.name));
    if (male) return male;
  } else if (profile === 'kenzo') {
    // Prefer a clean US English voice distinct from deep male voices
    const youth = pool.find(
      (v) =>
        /en[-_]us/i.test(v.lang) &&
        !MALE_VOICE_RE.test(v.name) &&
        !/google uk english female/i.test(v.name),
    );
    if (youth) return youth;
  } else if (profile === 'robot' || profile === 'until_playful') {
    const crisp = pool.find((v) => /google us english|en[-_]us/i.test(`${v.name} ${v.lang}`));
    if (crisp) return crisp;
  }

  return pool.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ?? pool[0];
}

class VoiceManager {
  private activeUtterances = new Set<SpeechSynthesisUtterance>();
  private activeAborts = new Set<() => void>();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }

  /**
   * Speaks text via Web Speech API. Returns an abort function that cancels only
   * the pending onComplete callback/timers for this call (without calling speechSynthesis.cancel()).
   */
  speak(
    text: string,
    lang: 'en-US' | 'id-ID' = 'en-US',
    options: SpeakOptions = {},
  ): () => void {
    const {
      interrupt = false,
      voiceProfile = 'default',
      onComplete,
      postEndDelayMs = 0,
      fallbackTimeoutMs = 4500,
    } = options;

    if (interrupt) {
      this.stop();
    }

    let settled = false;
    let aborted = false;
    let fallbackTimer: number | null = null;
    let postEndTimer: number | null = null;

    const clearTimers = () => {
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      if (postEndTimer !== null) {
        window.clearTimeout(postEndTimer);
        postEndTimer = null;
      }
    };

    const abort = () => {
      aborted = true;
      settled = true;
      clearTimers();
      this.activeAborts.delete(abort);
    };

    this.activeAborts.add(abort);

    const finish = (delayMs: number) => {
      if (settled || aborted) return;
      settled = true;
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      if (!onComplete) {
        this.activeAborts.delete(abort);
        return;
      }
      if (delayMs > 0) {
        postEndTimer = window.setTimeout(() => {
          postEndTimer = null;
          this.activeAborts.delete(abort);
          if (!aborted) {
            onComplete();
          }
        }, delayMs);
      } else {
        this.activeAborts.delete(abort);
        onComplete();
      }
    };

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onComplete) {
        fallbackTimer = globalThis.setTimeout(
          () => finish(0),
          Math.min(fallbackTimeoutMs, 600),
        ) as unknown as number;
      } else {
        this.activeAborts.delete(abort);
      }
      return abort;
    }

    if (onComplete) {
      fallbackTimer = window.setTimeout(() => {
        finish(0);
      }, fallbackTimeoutMs);
    }

    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;

      if (voiceProfile === 'female') {
        utter.pitch = 1.32;
        utter.rate = 0.98;
      } else if (voiceProfile === 'adult_male') {
        utter.pitch = 0.82;
        utter.rate = 0.94;
      } else if (voiceProfile === 'robot') {
        utter.pitch = 1.15;
        utter.rate = 1.08;
      } else if (voiceProfile === 'until_playful') {
        utter.pitch = 1.25;
        utter.rate = 1.12;
      } else if (voiceProfile === 'kenzo') {
        utter.pitch = 1.18;
        utter.rate = 1.0;
      } else {
        utter.rate = lang.startsWith('en') ? 0.92 : 0.98;
        utter.pitch = lang.startsWith('en') ? 1.05 : 1.1;
      }

      const voices = window.speechSynthesis.getVoices();
      const match = pickVoiceForProfile(voices, lang, voiceProfile);
      if (match) utter.voice = match;

      // Retain reference until utterance ends to prevent Chromium GC from dropping onend
      this.activeUtterances.add(utter);

      utter.onend = () => {
        this.activeUtterances.delete(utter);
        finish(postEndDelayMs);
      };

      utter.onerror = (ev) => {
        this.activeUtterances.delete(utter);
        if (aborted || ev.error === 'canceled' || ev.error === 'interrupted') {
          abort();
          return;
        }
        finish(Math.max(postEndDelayMs, 400));
      };

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utter);
    } catch {
      finish(Math.max(postEndDelayMs, 400));
    }

    return abort;
  }

  stop(): void {
    for (const abort of Array.from(this.activeAborts)) {
      abort();
    }
    this.activeAborts.clear();
    this.activeUtterances.clear();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const AudioMgr = new AudioManager();
export const VoiceMgr = new VoiceManager();
