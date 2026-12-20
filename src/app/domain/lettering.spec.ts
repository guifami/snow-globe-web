import { inLines, pointsOn } from './lettering';

describe('inLines', () => {
  it.each([
    ['Ana', ['Ana']],
    ['  Ana   Bia ', ['Ana Bia']],
    ['Maximiliano', ['Maximiliano']],
    ['Maria Eduarda', ['Maria', 'Eduarda']],
    ['Vó Maria e vô João', ['Vó Maria', 'e vô João']],
    ['', ['']],
  ])('breaks "%s" where the lines are most alike', (text, lines) => {
    expect(inLines(text)).toEqual(lines);
  });
});

describe('pointsOn', () => {
  const page = (draw: (x: number, y: number) => boolean) => ({
    width: 200,
    height: 80,
    ink: new Uint8ClampedArray(200 * 80).map((_, i) =>
      draw(i % 200, Math.floor(i / 200)) ? 255 : 0,
    ),
  });

  it('gives nothing without ink', () => {
    expect(
      pointsOn(
        page(() => false),
        100,
      ),
    ).toHaveLength(0);
  });

  it('spreads close to the number of points asked, only over the ink', () => {
    const points = pointsOn(
      page((x) => x < 100),
      500,
    );
    expect(points.length / 3).toBeGreaterThan(430);
    expect(points.length / 3).toBeLessThanOrEqual(500);
    for (let i = 0; i < points.length; i += 3) expect(points[i]).toBeLessThan(0);
  });

  it('puts the first row above and bends the text around the tree', () => {
    const points = pointsOn(
      page(() => true),
      400,
    );
    const all = Array.from({ length: points.length / 3 }, (_, i) => points.slice(i * 3, i * 3 + 3));
    expect(all[0][1]).toBeGreaterThan(all.at(-1)![1]);
    for (const [x, , z] of all) expect(Math.hypot(x, z)).toBeCloseTo(0.53, 4);
    const middle = all.filter(([x]) => Math.abs(x) < 0.03);
    const side = all.filter(([x]) => Math.abs(x) > 0.3);
    expect(Math.min(...middle.map(([, , z]) => z))).toBeGreaterThan(
      Math.max(...side.map(([, , z]) => z)),
    );
  });
});
