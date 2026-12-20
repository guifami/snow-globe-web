import { DOCUMENT, inject, Injectable } from '@angular/core';
import { arrange, between, lengthOf, Note } from '../domain/score';
import { Tune } from '../domain/tunes';
import { Orchestra } from '../ports/orchestra';

/** Seconds of music that are already on their way to the speaker. */
const AHEAD = 0.3;
const EVERY = 70;
const ECHO = 2.4;

/** One of the vibrations of an instrument. */
interface Overtone {
  /** Times the pitch of the note. */
  ratio: number;
  force: number;
  /** Seconds until silence. */
  lasts: number;
}

/** The tooth of a music box, a string and a small bell are the same idea with other overtones. */
const PLUCKED: Record<'box' | 'harp' | 'glass', readonly Overtone[]> = {
  box: [
    { ratio: 1, force: 0.34, lasts: 2.1 },
    { ratio: 2.01, force: 0.1, lasts: 1.1 },
    { ratio: 6.27, force: 0.05, lasts: 0.16 },
  ],
  harp: [
    { ratio: 1, force: 0.36, lasts: 1.3 },
    { ratio: 2, force: 0.14, lasts: 0.7 },
    { ratio: 3, force: 0.05, lasts: 0.35 },
  ],
  glass: [
    { ratio: 1, force: 0.2, lasts: 1.5 },
    { ratio: 2.76, force: 0.06, lasts: 0.5 },
  ],
};

interface Hall {
  context: AudioContext;
  /** Where the instruments plug in. */
  stage: GainNode;
  noise: AudioBuffer;
}

/** Nothing is recorded: each note is made on the spot by the Web Audio API. */
@Injectable()
export class BrowserOrchestra extends Orchestra {
  private readonly document = inject(DOCUMENT);
  private hall: Hall | null = null;
  private tune: Tune | null = null;
  private notes: Note[] = [];
  private length = 0;
  private started = 0;
  private played = 0;
  private clock: ReturnType<typeof setInterval> | undefined;

  play(tune: Tune, level: number): void {
    const { context, stage } = this.open();
    this.notes = arrange(tune, level);
    if (tune === this.tune) return;
    this.stop();
    this.tune = tune;
    this.length = lengthOf(tune);
    this.started = context.currentTime + 0.12;
    this.played = 0;
    stage.gain.setTargetAtTime(0.85, context.currentTime, 0.05);
    this.clock = setInterval(() => this.ahead(), EVERY);
    this.ahead();
  }

  stop(): void {
    clearInterval(this.clock);
    if (!this.tune) return;
    this.tune = null;
    const { context, stage } = this.hall!;
    stage.gain.setTargetAtTime(0, context.currentTime, 0.12);
  }

  pulse(): number | null {
    if (!this.tune) return null;
    const passed = Math.max(0, this.hall!.context.currentTime - this.started);
    return (passed * this.tune.tempo) / 60 / this.tune.pulse;
  }

  swirl(force: number): void {
    const { context, noise } = this.open();
    const now = context.currentTime;
    const water = this.hiss(noise, 'bandpass', 500, 0.9, context.destination);
    water.filter.frequency.setValueAtTime(380, now);
    water.filter.frequency.exponentialRampToValueAtTime(1500, now + 0.25);
    water.filter.frequency.exponentialRampToValueAtTime(260, now + 1.5);
    water.gain.gain.setValueAtTime(0.0001, now);
    water.gain.gain.exponentialRampToValueAtTime(0.16 * force, now + 0.16);
    water.gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    water.source.start(now, 0, 1.7);
  }

  /** Browsers only give the speaker after a tap, so the hall opens with the first sound. */
  private open(): Hall {
    if (this.hall) return this.hall;
    const { defaultView } = this.document;
    const context = new defaultView!.AudioContext();
    void context.resume();
    const stage = context.createGain();
    stage.gain.value = 0;
    const limit = context.createDynamicsCompressor();
    stage.connect(limit);
    limit.connect(context.destination);

    const noise = this.record(context, 2, () => 1);
    const echo = context.createConvolver();
    echo.buffer = this.record(context, ECHO, (t) => (1 - t) ** 3.2);
    const wet = context.createGain();
    wet.gain.value = 0.32;
    stage.connect(echo);
    echo.connect(wet);
    wet.connect(limit);

    // With the tab hidden the clock sleeps, so the music waits for who was listening.
    this.document.addEventListener('visibilitychange', () => {
      void (this.document.hidden ? context.suspend() : context.resume());
    });
    return (this.hall = { context, stage, noise });
  }

  /** Noise that follows a curve, on both sides. */
  private record(
    context: AudioContext,
    seconds: number,
    curve: (t: number) => number,
  ): AudioBuffer {
    const length = Math.round(seconds * context.sampleRate);
    const buffer = context.createBuffer(2, length, context.sampleRate);
    for (const side of [0, 1]) {
      const samples = buffer.getChannelData(side);
      for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * curve(i / length);
    }
    return buffer;
  }

  private ahead(): void {
    const { context } = this.hall!;
    const { tempo } = this.tune!;
    const until = ((context.currentTime + AHEAD - this.started) * tempo) / 60;
    for (const note of between(this.notes, this.length, this.played, until)) {
      this.sound(note, this.started + (note.at * 60) / tempo, (note.length * 60) / tempo);
    }
    this.played = Math.max(this.played, until);
  }

  private sound({ voice, pitch, force }: Note, at: number, seconds: number): void {
    const { noise } = this.hall!;
    const tone = 440 * 2 ** ((pitch - 69) / 12);
    if (voice === 'sleigh') {
      const bells = this.hiss(noise, 'highpass', 7200, 1);
      this.fade(bells.gain.gain, at, 0.05 * force, 0.004, 0.13);
      bells.source.start(at, Math.random(), 0.2);
    } else if (voice === 'drum') {
      const skin = this.vibrate('sine', tone, at, 0.6);
      skin.tone.frequency.setValueAtTime(tone * 2, at);
      skin.tone.frequency.exponentialRampToValueAtTime(tone, at + 0.09);
      this.fade(skin.gain.gain, at, 0.5 * force, 0.005, 0.5);
    } else if (voice === 'strings') {
      for (const detune of [-7, 6]) {
        const bow = this.vibrate('triangle', tone, at, seconds + 0.5);
        bow.tone.detune.value = detune;
        bow.gain.gain.setValueAtTime(0, at);
        bow.gain.gain.linearRampToValueAtTime(0.085 * force, at + Math.min(0.28, seconds / 2));
        bow.gain.gain.setTargetAtTime(0, at + seconds, 0.13);
      }
    } else {
      for (const { ratio, force: share, lasts } of PLUCKED[voice]) {
        const tooth = this.vibrate('sine', tone * ratio, at, lasts);
        this.fade(tooth.gain.gain, at, share * force, 0.003, lasts);
      }
    }
  }

  private vibrate(shape: OscillatorType, pitch: number, at: number, seconds: number) {
    const { context, stage } = this.hall!;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = shape;
    tone.frequency.value = pitch;
    tone.connect(gain);
    gain.connect(stage);
    tone.start(at);
    tone.stop(at + seconds + 0.05);
    return { tone, gain };
  }

  private hiss(
    noise: AudioBuffer,
    type: BiquadFilterType,
    pitch: number,
    sharp: number,
    to: AudioNode = this.hall!.stage,
  ) {
    const { context } = this.hall!;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    const gain = context.createGain();
    source.connect(filter);
    filter.connect(gain);
    gain.connect(to);
    return { source, filter, gain };
  }

  /** A sudden sound that goes away. */
  private fade(gain: AudioParam, at: number, force: number, rise: number, lasts: number): void {
    gain.setValueAtTime(0.0001, at);
    gain.exponentialRampToValueAtTime(force, at + rise);
    gain.exponentialRampToValueAtTime(0.0001, at + lasts);
  }
}
