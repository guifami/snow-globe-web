/** A text already drawn: how much ink there is in each point, from 0 to 255. */
export interface Ink {
  width: number;
  height: number;
  ink: Uint8ClampedArray;
}

/** Where the text stands inside the globe. */
const WIDTH = 0.86;
const HEIGHT = 0.36;
const MIDDLE = 0.03;
const CURVE = 0.53;

/** Breaks a long name in two lines, in the space that leaves them most alike. */
export function inLines(text: string): string[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean.length <= 9 || !clean.includes(' ')) return [clean];
  const spaces = [...clean.matchAll(/ /g)].map(({ index }) => index);
  const best = spaces.reduce((a, b) =>
    Math.abs(b - clean.length / 2) < Math.abs(a - clean.length / 2) ? b : a,
  );
  return [clean.slice(0, best), clean.slice(best + 1)];
}

/** Spreads up to `count` points over the ink, evenly, on a curtain that bends around the tree. */
export function pointsOn({ width, height, ink }: Ink, count: number): Float32Array {
  const area = ink.reduce((sum, value) => sum + (value > 127 ? 1 : 0), 0);
  const points: number[] = [];
  if (!area) return new Float32Array();
  // Rows of a honeycomb leave the least empty space between the flakes.
  const step = Math.sqrt(area / count / 0.866);
  const scale = Math.min(WIDTH / width, HEIGHT / height);
  for (let row = 0, y = step / 2; y < height; row++, y += step * 0.866) {
    for (let x = (row % 2 ? 1 : 0.5) * step; x < width; x += step) {
      if (ink[Math.floor(y) * width + Math.floor(x)] <= 127) continue;
      const across = (x - width / 2) * scale;
      const angle = across / CURVE;
      points.push(
        Math.sin(angle) * CURVE,
        MIDDLE - (y - height / 2) * scale,
        Math.cos(angle) * CURVE,
      );
    }
  }
  return new Float32Array(points.slice(0, count * 3));
}
