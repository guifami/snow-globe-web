import { loadedDice } from './dice';
import { Fireworks } from './fireworks';
import { GLASS } from './snowfall';

const lit = ({ sparks }: Fireworks) => {
  const found: number[][] = [];
  for (let i = 0; i < sparks.length; i += 7)
    if (sparks[i + 3] > 0) found.push([...sparks.slice(i, i + 7)]);
  return found;
};

describe('Fireworks', () => {
  it('starts dark', () => {
    const fireworks = new Fireworks();
    fireworks.step(0.1);
    expect(lit(fireworks)).toHaveLength(0);
    expect(fireworks.flash).toBe(0);
  });

  it('opens a ball of sparks, lights the village and goes out', () => {
    const fireworks = new Fireworks(loadedDice(1));
    fireworks.launch();
    expect(fireworks.flash).toBe(1);
    fireworks.step(0.1);
    const small =
      Math.max(...lit(fireworks).map(([x]) => x)) - Math.min(...lit(fireworks).map(([x]) => x));
    fireworks.step(0.6);
    const large =
      Math.max(...lit(fireworks).map(([x]) => x)) - Math.min(...lit(fireworks).map(([x]) => x));
    expect(large).toBeGreaterThan(small * 2);
    expect(fireworks.flash).toBeLessThan(0.3);
    fireworks.step(2);
    expect(lit(fireworks)).toHaveLength(0);
    expect(fireworks.flash).toBe(0);
  });

  it('stays inside the glass, even with many at the same time', () => {
    const fireworks = new Fireworks(loadedDice(9));
    for (let i = 0; i < 40; i++) {
      fireworks.launch();
      fireworks.step(0.12);
      for (const [x, y, z] of lit(fireworks)) expect(Math.hypot(x, y, z)).toBeLessThan(GLASS);
    }
  });
});
