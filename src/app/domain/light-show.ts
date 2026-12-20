import { Level } from './exaggeration';
import { Lights, SWITCHES } from './lights';

/** Lamps that take turns, in pairs: while one rests, the other shines. */
const PAIRS = [
  ['treeA', 'treeB'],
  ['partyA', 'partyB'],
  ['gold', 'colors'],
  ['fairA', 'fairB'],
] as const;

/** Flames are never still, and never two of them at the same time. */
function flame(time: number, seed: number): number {
  return (
    1 +
    0.1 * Math.sin(time * 9.1 + seed) * Math.sin(time * 3.7 + seed * 2) +
    0.07 * Math.sin(time * 17.3 + seed * 3) +
    0.05 * Math.sin(time * 1.3 + seed)
  );
}

/**
 * What each switch should have now.
 * @param beat beats of the music so far. It makes the lamps dance.
 * @param calm for who asked the system for less movement: nothing blinks.
 */
export function lightsAt(level: Level, time: number, beat: number, calm: boolean): Lights {
  const lights = { ...level.lights };
  if (calm) return lights;
  lights.fire *= flame(time, 0);
  lights.candles *= flame(time * 0.7, 4);
  PAIRS.forEach(([one, other], i) => {
    // A whole turn takes two beats, so it never gets close to a strobe light.
    const turn = 0.5 + 0.5 * Math.cos(Math.PI * beat + (i % 2) * (Math.PI / 2));
    lights[one] *= 1 - level.blink * turn;
    lights[other] *= 1 - level.blink * (1 - turn);
  });
  return lights;
}

/** Lamps take a moment to warm up and to cool down. */
export function warmUp(now: Lights, goal: Lights, seconds: number, rate: number): Lights {
  const share = 1 - Math.exp(-seconds * rate);
  const next = { ...now };
  for (const name of SWITCHES) next[name] += (goal[name] - now[name]) * share;
  return next;
}
