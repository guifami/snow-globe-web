import { Tune } from './tunes';

/** Who plays each note. */
export type Voice = 'box' | 'harp' | 'sleigh' | 'strings' | 'glass' | 'drum';

export interface Note {
  /** In beats, from the start of the tune. */
  at: number;
  length: number;
  /** In semitones: 69 is the A of the tuning fork. */
  pitch: number;
  voice: Voice;
  /** From 0 to 1. */
  force: number;
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitchOf = (name: string, octave: number) =>
  12 * (octave + 1) + STEPS[name[0]] + (name.includes('b') ? -1 : 0);

interface Sound {
  name: string;
  at: number;
  length: number;
}

function read(line: string): Sound[] {
  let at = 0;
  return line
    .trim()
    .split(/\s+/)
    .map((word) => {
      const [name, beats] = word.split(':');
      const sound = { name, at, length: Number(beats) };
      at += sound.length;
      return sound;
    });
}

/** The three or four notes of a chord, around the middle of the piano. */
function chord(name: string): number[] {
  const [, root, kind] = /^([A-G]b?)(.*)$/.exec(name)!;
  const base = pitchOf(root, 4) - (pitchOf(root, 4) > 66 ? 12 : 0);
  return [base, base + (kind === 'm' ? 3 : 4), base + 7, ...(kind === '7' ? [base + 10] : [])];
}

/** Everything that the orchestra plays at each level. The quiet one is just a music box. */
export function arrange(tune: Tune, level: number): Note[] {
  const notes: Note[] = [];
  const play = (voice: Voice, at: number, length: number, pitch: number, force: number) =>
    notes.push({ voice, at, length, pitch, force });

  for (const { name, at, length } of read(tune.melody)) {
    if (name === '.') continue;
    const pitch = pitchOf(name.slice(0, -1), Number(name.at(-1)));
    play('box', at, length, pitch + 12, 0.9);
    if (level >= 3) play('glass', at, length, pitch + 24, 0.4);
    if (level >= 4) play('strings', at, length, pitch, 0.6);
  }
  for (const { name, at, length } of read(tune.harmony)) {
    const tones = chord(name);
    const ladder = [...tones, tones[0] + 12, tones[1] + 12];
    const pace = tune.bar === 6 ? 1 : tune.bar === 3 ? 0.5 : 1;
    for (let i = 0; i * pace < length; i++) {
      const step = i % (2 * ladder.length - 2);
      const tone = ladder[step < ladder.length ? step : 2 * ladder.length - 2 - step];
      play(level >= 1 ? 'harp' : 'box', at + i * pace, pace, tone + 12, i ? 0.3 : 0.42);
    }
    if (level >= 3) for (const tone of tones) play('strings', at, length, tone, 0.34);
  }
  const length = lengthOf(tune);
  if (level >= 2) {
    for (let at = 0; at < length; at += tune.pulse / 2)
      play('sleigh', at, 0.2, 0, at % tune.bar ? 0.4 : 0.8);
  }
  if (level >= 4) {
    for (let at = 0; at < length; at += tune.bar) play('drum', at, 1, 36, 0.9);
  }
  return notes.sort((a, b) => a.at - b.at);
}

export function lengthOf(tune: Tune): number {
  return read(tune.harmony).reduce((sum, { length }) => sum + length, 0);
}

/** The notes that start in a stretch of time. The tune goes around, so beats never end. */
export function between(notes: readonly Note[], length: number, from: number, to: number): Note[] {
  const found: Note[] = [];
  for (let round = Math.floor(from / length); round * length < to; round++) {
    for (const note of notes) {
      const at = note.at + round * length;
      if (at >= from && at < to) found.push({ ...note, at });
    }
  }
  return found;
}
