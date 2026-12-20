import { arrange, between, lengthOf, Voice } from './score';
import { TUNES } from './tunes';

const voices = (level: number) =>
  new Set<Voice>(arrange(TUNES[0], level).map(({ voice }) => voice));

describe('the songs', () => {
  it.each(TUNES.map((tune) => [tune.title, tune] as const))(
    '%s ends melody and harmony together',
    (_, tune) => {
      const melody = tune.melody
        .trim()
        .split(/\s+/)
        .reduce((sum, word) => sum + Number(word.split(':')[1]), 0);
      expect(melody).toBe(lengthOf(tune));
      expect(lengthOf(tune) % tune.bar).toBe(0);
    },
  );

  it('reads the notes: the first one of Noite Feliz is a G', () => {
    const [first] = arrange(TUNES[0], 0).filter(
      ({ voice, force }) => voice === 'box' && force > 0.5,
    );
    // One octave up, where the music boxes sing.
    expect(first).toEqual({ voice: 'box', at: 0, length: 1.5, pitch: 91, force: 0.9 });
  });

  it('knows flats, minor chords and sevenths', () => {
    const melody = arrange(TUNES[2], 0).filter(({ force }) => force === 0.9);
    expect(melody.some(({ pitch }) => pitch % 12 === 10)).toBe(true);
    const tones = (from: number, to: number) =>
      new Set(
        arrange(TUNES[2], 3)
          .filter(({ voice, at }) => voice === 'strings' && at >= from && at < to)
          .map(({ pitch }) => pitch % 12),
      );
    expect(tones(6, 7)).toEqual(new Set([7, 10, 2]));
    expect(tones(7, 9)).toEqual(new Set([0, 4, 7, 10]));
  });

  it('calls more instruments at each level', () => {
    expect(voices(0)).toEqual(new Set(['box']));
    expect(voices(1)).toEqual(new Set(['box', 'harp']));
    expect(voices(2)).toEqual(new Set(['box', 'harp', 'sleigh']));
    expect(voices(3)).toEqual(new Set(['box', 'harp', 'sleigh', 'glass', 'strings']));
    expect(voices(4)).toEqual(new Set(['box', 'harp', 'sleigh', 'glass', 'strings', 'drum']));
  });
});

describe('between', () => {
  const notes = [0, 1, 3].map((at) => ({
    at,
    length: 1,
    pitch: 60,
    voice: 'box' as const,
    force: 1,
  }));
  const times = (from: number, to: number) => between(notes, 4, from, to).map(({ at }) => at);

  it('finds each note once, round after round', () => {
    expect(times(0, 1)).toEqual([0]);
    expect(times(1, 4)).toEqual([1, 3]);
    expect(times(3.5, 9.5)).toEqual([4, 5, 7, 8, 9]);
    expect(times(2, 2)).toEqual([]);
  });
});
