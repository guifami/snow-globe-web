import { Frost, ICE_SIZE } from './frost';

describe('Frost', () => {
  it('arrives all frozen', () => {
    const frost = new Frost();
    expect(frost.cleared).toBe(0);
    expect(frost.enough).toBe(false);
    expect(frost.gone).toBe(false);
  });

  it('opens where the finger passes', () => {
    const frost = new Frost();
    frost.wipe(0, 0.5, 0, 0.5);
    const at = (x: number, y: number) =>
      frost.film[
        Math.floor(((y + 1) / 2) * ICE_SIZE) * ICE_SIZE + Math.floor(((x + 1) / 2) * ICE_SIZE)
      ];
    expect(at(0, 0.5)).toBe(0);
    expect(at(0, -0.5)).toBe(255);
    expect(at(0.5, 0.5)).toBe(255);
  });

  it('opens the whole way of a fast finger, even past the edge', () => {
    const frost = new Frost();
    frost.wipe(-1.5, 0, 1.5, 0);
    const row = frost.film.slice((ICE_SIZE / 2) * ICE_SIZE, (ICE_SIZE / 2 + 1) * ICE_SIZE);
    expect(row.every((ice) => ice === 0)).toBe(true);
  });

  it('says when it is enough', () => {
    const frost = new Frost();
    for (let y = -0.9; y < 0.4; y += 0.08) frost.wipe(-1, y, 1, y);
    expect(frost.cleared).toBeGreaterThan(0.42);
    expect(frost.enough).toBe(true);
  });

  it('only melts when it should, and once', () => {
    const frost = new Frost();
    expect(frost.step(1)).toBe(false);
    frost.melt();
    expect(frost.step(0.5)).toBe(true);
    expect(frost.gone).toBe(false);
    expect(frost.step(5)).toBe(true);
    expect(frost.gone).toBe(true);
    expect(frost.step(1)).toBe(false);
  });
});
