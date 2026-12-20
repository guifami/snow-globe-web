import { LEVELS, USUAL_LEVEL } from './exaggeration';
import { lightsAt, warmUp } from './light-show';
import { DARK, Lights, SWITCHES } from './lights';

const total = (lights: Lights) => SWITCHES.reduce((sum, name) => sum + lights[name], 0);

describe('levels', () => {
  it('each one has more light, more snow and more fuss than the one before', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(total(LEVELS[i].lights)).toBeGreaterThan(total(LEVELS[i - 1].lights));
      expect(LEVELS[i].snow).toBeGreaterThan(LEVELS[i - 1].snow);
      expect(LEVELS[i].rides).toBeGreaterThanOrEqual(LEVELS[i - 1].rides);
    }
    expect(LEVELS[USUAL_LEVEL].name).toBe('Exagerado');
  });
});

describe('lightsAt', () => {
  const top = LEVELS[4];

  it('keeps still for who asked for less movement', () => {
    expect(lightsAt(top, 3, 1.5, true)).toEqual(top.lights);
  });

  it('makes the flames tremble, each one in its own way', () => {
    const at = [0, 0.1, 0.2, 0.3].map((time) => lightsAt(LEVELS[0], time, 0, false));
    expect(new Set(at.map(({ fire }) => fire)).size).toBe(4);
    expect(new Set(at.map(({ fire, candles }) => fire / candles)).size).toBe(4);
    expect(at.every(({ fire }) => fire > 0.7 && fire < 1.3)).toBe(true);
  });

  it('gives each string of lamps its turn', () => {
    const [on, off] = [lightsAt(top, 0, 1, false), lightsAt(top, 0, 0, false)];
    expect(on.treeA).toBeGreaterThan(on.treeB);
    expect(off.treeB).toBeGreaterThan(off.treeA);
  });

  it('never blinks faster than three times a second, not even in the fastest song', () => {
    // 1.4 beats of the lamps per second, and a whole turn every two beats.
    const samples = Array.from(
      { length: 400 },
      (_, i) => lightsAt(top, 0, (i / 400) * 1.4, false).partyA,
    );
    const turns = samples.filter(
      (now, i) => i > 1 && (now - samples[i - 1]) * (samples[i - 1] - samples[i - 2]) < 0,
    );
    expect(turns.length).toBeLessThanOrEqual(3);
  });
});

describe('warmUp', () => {
  it('gets closer to the goal little by little', () => {
    const goal = LEVELS[4].lights;
    const soon = warmUp(DARK, goal, 0.1, 5);
    const later = warmUp(soon, goal, 2, 5);
    for (const name of SWITCHES) {
      expect(soon[name]).toBeGreaterThan(0);
      expect(soon[name]).toBeLessThan(goal[name] / 2);
      expect(later[name]).toBeCloseTo(goal[name], 2);
    }
  });
});
