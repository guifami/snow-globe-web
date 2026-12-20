// From light to files.
import type { Picture } from './tracer';

export async function save(path: string, content: Blob | ArrayBuffer): Promise<void> {
  await fetch(`/save/${path}`, { method: 'POST', body: content });
}

/** The same film curve that the page uses (ACES, fitted by Stephen Hill). */
export function film([r, g, b]: [number, number, number]): [number, number, number] {
  const i = [
    0.59719 * r + 0.35458 * g + 0.04823 * b,
    0.076 * r + 0.90834 * g + 0.01566 * b,
    0.0284 * r + 0.13383 * g + 0.83777 * b,
  ];
  const f = i.map(
    (x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081),
  );
  return [
    1.60475 * f[0] - 0.53108 * f[1] - 0.07367 * f[2],
    -0.10208 * f[0] + 1.10813 * f[1] - 0.00605 * f[2],
    -0.00327 * f[0] - 0.07276 * f[1] + 1.07602 * f[2],
  ];
}

const curve = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

export async function develop({ width, height, data }: Picture, exposure: number): Promise<Blob> {
  const image = new ImageData(width, height);
  for (let i = 0; i < data.length; i += 4) {
    const rgb = film([data[i] * exposure, data[i + 1] * exposure, data[i + 2] * exposure]);
    for (let c = 0; c < 3; c++)
      image.data[i + c] = Math.round(curve(Math.min(1, Math.max(0, rgb[c]))) * 255);
    image.data[i + 3] = 255;
  }
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  return canvas.convertToBlob({ type: 'image/png' });
}

/** Keeps the light of a picture in 8 bits: a root saves the shadows, and `top` restores the scale. */
export async function negative(
  { width, height, data }: Picture,
  top: number,
  root: number,
  quality: number,
): Promise<Blob> {
  const image = new ImageData(width, height);
  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++)
      image.data[i + c] = Math.round(
        Math.min(1, Math.max(0, data[i + c] / top)) ** (1 / root) * 255,
      );
    image.data[i + 3] = 255;
  }
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  return canvas.convertToBlob({ type: 'image/webp', quality });
}

export async function zipped(content: ArrayBuffer): Promise<ArrayBuffer> {
  return new Response(
    new Blob([content]).stream().pipeThrough(new CompressionStream('gzip')),
  ).arrayBuffer();
}
