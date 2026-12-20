import { loadedDice } from './dice';
import { GLASS, Snowfall } from './snowfall';

const run = (snow: Snowfall, seconds: number, fall = 0) => {
  for (let t = 0; t < seconds; t += 1 / 60) snow.step(1 / 60, fall);
};
const flakesOf = ({ flakes, count }: Snowfall) =>
  Array.from({ length: count }, (_, i) => {
    const [x, y, z, size] = flakes.slice(i * 4, i * 4 + 4);
    return { x, y, z, size, out: Math.hypot(x, y, z) };
  });
const inTheAir = (snow: Snowfall) => flakesOf(snow).filter(({ size }) => size > 0).length;

describe('Snowfall', () => {
  it('starts with part of the snow in the air', () => {
    const snow = new Snowfall(1000, loadedDice(1));
    expect(inTheAir(snow)).toBeGreaterThan(200);
    expect(inTheAir(snow)).toBeLessThan(500);
  });

  it('rolls its own dice', () => {
    expect(inTheAir(new Snowfall(200))).toBeGreaterThan(0);
  });

  it('rests on the ground when nobody shakes it', () => {
    const snow = new Snowfall(400, loadedDice(2));
    run(snow, 30);
    expect(inTheAir(snow)).toBe(0);
  });

  it('never stops falling where it keeps snowing', () => {
    const snow = new Snowfall(400, loadedDice(2));
    run(snow, 30, 40);
    expect(inTheAir(snow)).toBeGreaterThan(50);
  });

  it('takes all of the snow up with a strong shake', () => {
    const snow = new Snowfall(400, loadedDice(3));
    run(snow, 30);
    snow.shake(1);
    expect(snow.storm).toBe(1);
    expect(inTheAir(snow)).toBe(400);
    run(snow, 1);
    const middle = flakesOf(snow).reduce((sum, { y }) => sum + y, 0) / 400;
    expect(middle).toBeGreaterThan(-0.2);
  });

  it('takes only some with a weak one', () => {
    const snow = new Snowfall(400, loadedDice(3));
    run(snow, 30);
    snow.shake(0.2);
    expect(inTheAir(snow)).toBeGreaterThan(50);
    expect(inTheAir(snow)).toBeLessThan(200);
  });

  it('turns to the side of the shake and calms down', () => {
    const turned = (side: number) => {
      const snow = new Snowfall(300, loadedDice(4));
      snow.shake(0.9, side);
      run(snow, 0.6);
      const before = flakesOf(snow);
      run(snow, 0.1);
      const spin = flakesOf(snow).reduce(
        (sum, { x, z }, i) =>
          sum + before[i].x * (z - before[i].z) - before[i].z * (x - before[i].x),
        0,
      );
      return Math.sign(spin);
    };
    expect(turned(1)).toBe(1);
    expect(turned(-1)).toBe(-1);
    const snow = new Snowfall(10, loadedDice(4));
    snow.shake(1);
    run(snow, 12);
    expect(snow.storm).toBeLessThan(0.02);
  });

  it('never leaves the glass', () => {
    const snow = new Snowfall(500, loadedDice(5));
    for (let i = 0; i < 12; i++) {
      snow.shake(1, i % 2 ? 1 : -1);
      run(snow, 0.4);
      expect(Math.max(...flakesOf(snow).map(({ out }) => out))).toBeLessThanOrEqual(GLASS + 1e-5);
    }
  });

  it('writes with the flakes that it needs, and lets them fall after', () => {
    const snow = new Snowfall(300, loadedDice(6));
    run(snow, 30);
    const points = new Float32Array(
      Array.from({ length: 100 }, (_, i) => [i / 400, 0.1, 0.3]).flat(),
    );
    snow.write(points);
    expect(inTheAir(snow)).toBe(100);
    run(snow, 4);
    flakesOf(snow)
      .slice(0, 100)
      .forEach(({ x, y, z }, i) => {
        expect(Math.hypot(x - i / 400, y - 0.1, z - 0.3)).toBeLessThan(0.01);
      });
    snow.write(null);
    run(snow, 30);
    expect(inTheAir(snow)).toBe(0);
  });

  it('writes a long text with all the snow that there is', () => {
    const snow = new Snowfall(20, loadedDice(6));
    snow.write(new Float32Array(300).fill(0.1));
    run(snow, 1);
    expect(inTheAir(snow)).toBe(20);
  });

  it('does not jump when the page was hidden for a long time', () => {
    const snow = new Snowfall(50, loadedDice(7));
    const before = flakesOf(snow);
    snow.step(900, 0);
    flakesOf(snow).forEach(({ y }, i) => expect(Math.abs(y - before[i].y)).toBeLessThan(0.05));
  });
});
