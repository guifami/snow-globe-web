import { loadedDice } from '../domain/dice';
import { Moment } from '../ports/theater';
import { Show } from './show';

const make = (calm = false, flakes = 300) => new Show({ flakes, calm, roll: loadedDice(1) });

const run = (
  show: Show,
  seconds: number,
  beats: ((time: number) => number) | null = null,
): Moment => {
  let moment!: Moment;
  for (let t = 0; t < seconds; t += 1 / 60) moment = show.advance(1 / 60, beats && beats(t));
  return moment;
};
const copy = (moment: Moment) => structuredClone(moment);
const POINTS = new Float32Array(Array.from({ length: 80 }, (_, i) => [i / 400, 0.1, 0.3]).flat());

describe('Show', () => {
  it('waits in the dark until someone wakes it', () => {
    const show = make();
    show.setLevel(4);
    const { lights, rides } = run(show, 5);
    expect(lights.room).toBeGreaterThan(0.5);
    expect(lights.treeA + lights.gold + lights.partyA).toBeLessThan(0.01);
    expect(rides.flying).toBe(0);
  });

  it('turns on the room first and the globe last', () => {
    const show = make();
    show.setLevel(4);
    show.wake();
    const early = copy(run(show, 1));
    expect(early.lights.candles).toBeGreaterThan(0.5);
    expect(early.lights.fairB).toBe(0);
    const late = run(show, 5);
    expect(late.lights.fairB).toBeGreaterThan(0.2);
  });

  it('follows the dial: rides, flights, golden snow and fireworks', () => {
    const show = make();
    show.wake();
    show.setLevel(0);
    const quiet = copy(run(show, 8));
    expect(quiet.rides.train).toBeCloseTo(0.14, 5);
    expect(quiet.gilded).toBe(0);
    expect(quiet.flash).toBe(0);
    show.setLevel(4);
    let flash = 0;
    for (let i = 0; i < 12; i++) flash = Math.max(flash, run(show, 0.6, (t) => i + t).flash);
    const loud = run(show, 0.1);
    expect(loud.rides.train).toBeGreaterThan(0.3);
    expect(loud.rides.flying).toBeGreaterThan(0.9);
    expect(loud.gilded).toBeGreaterThan(0.9);
    expect(flash).toBeGreaterThan(0.1);
  });

  it('writes the name after the shake and lets it fall later', () => {
    const show = make();
    show.wake();
    show.spell(POINTS);
    run(show, 1);
    expect(show.writing).toBe(false);
    show.shake(0.8);
    run(show, 2);
    expect(show.writing).toBe(true);
    const reading = run(show, 3);
    expect(reading.glare).toBeGreaterThan(0.8);
    run(show, 5);
    expect(show.writing).toBe(false);
  });

  it('dims what is behind the letters', () => {
    const show = make(true);
    show.setLevel(3);
    show.wake();
    const before = run(show, 6).lights.gold;
    show.spell(POINTS);
    show.shake(0.8);
    expect(run(show, 5).lights.gold).toBeLessThan(before * 0.6);
  });

  it('writes nothing without a name', () => {
    const show = make();
    show.shake(0.8);
    run(show, 3);
    expect(show.writing).toBe(false);
  });

  it('drops the old name when another one comes, or with another shake', () => {
    const show = make();
    show.spell(POINTS);
    show.shake(0.8);
    run(show, 2);
    show.spell(POINTS.slice(0, 60));
    expect(show.writing).toBe(false);
    show.shake(0.5);
    run(show, 2);
    expect(show.writing).toBe(true);
    show.shake(0.5);
    expect(show.writing).toBe(false);
  });

  it('jumps, leans and comes back to the table', () => {
    const show = make();
    show.shake(1, -1);
    const up = copy(run(show, 0.05));
    expect(up.pose.lift).toBeGreaterThan(0);
    expect(up.pose.tilt).toBeLessThan(0);
    const { pose } = run(show, 4);
    expect(pose.lift).toBe(0);
    expect(Math.abs(pose.tilt)).toBeLessThan(0.001);
  });

  it('turns with the finger and keeps turning for a while after it', () => {
    const show = make();
    show.turn(0.1, 1 / 60);
    const held = copy(run(show, 0.5));
    expect(held.pose.spin).toBeCloseTo(0.1, 5);
    show.letGo();
    const free = copy(run(show, 0.5));
    expect(free.pose.spin).toBeGreaterThan(0.2);
  });

  it('stirs the snow when the finger is fast', () => {
    const inTheAir = ({ flakes }: Moment) =>
      flakes.filter((_, i) => i % 4 === 3 && flakes[i] > 0).length;
    const slow = make(false, 2000);
    const fast = make(false, 2000);
    for (const show of [slow, fast]) run(show, 25);
    for (let i = 0; i < 20; i++) {
      slow.turn(0.01, 1 / 60);
      fast.turn(i % 2 ? 0.4 : 0.5, 0);
    }
    expect(inTheAir(run(fast, 0.1))).toBeGreaterThan(inTheAir(run(slow, 0.1)) + 50);
  });

  describe('for who asked for less movement', () => {
    it('keeps the table still, the rides parked and the lamps steady', () => {
      const show = make(true);
      show.setLevel(4);
      show.wake();
      show.shake(1);
      show.turn(0.2, 0.016);
      show.letGo();
      const one = copy(run(show, 8));
      const two = run(show, 1);
      expect(one.pose).toEqual({ spin: 0.2, tilt: 0, lift: 0 });
      expect(two.rides.train).toBe(one.rides.train);
      expect(two.lights.treeA).toBeCloseTo(one.lights.treeA, 3);
    });
  });

  it('rolls its own dice when nobody gives one', () => {
    expect(new Show({ flakes: 5, calm: false }).advance(0.01, null).flakes).toHaveLength(20);
  });
});
