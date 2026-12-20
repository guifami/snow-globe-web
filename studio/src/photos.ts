// The final photos: for each lens, one picture of each circuit of lights.
import { EquirectCamera } from 'three-gpu-pathtracer';
import { Color, Group, Mesh, MeshPhysicalMaterial, Object3D, Scene, Vector3 } from 'three/webgpu';
import { FRAMES, GLOBE } from '../../src/scene/measures';
import { base } from './base';
import { StudioCamera } from './camera';
import { globe } from './double';
import { negative, save } from './lab';
import { Circuit, switchOn } from './paint';
import { room } from './room';
import { table } from './table';
import type { Picture, Tracer } from './tracer';

/** What the page turns on and off, and the lamps that each one commands. */
export const SWITCHES: Record<string, Circuit[]> = {
  room: ['room'],
  fire: ['fire'],
  candles: ['candles'],
  treeA: ['treeA'],
  treeB: ['treeB'],
  partyA: ['partyA'],
  partyB: ['partyB'],
  village: ['homes', 'pine'],
  fair: ['fair'],
};

export interface Job {
  samples: number;
  scale: number;
  only: string[];
  log: (text: string) => Promise<unknown>;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The part of the photo where the base is. */
function around(camera: StudioCamera): Rect {
  const points: Vector3[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    for (const y of [0, 0.56])
      points.push(new Vector3(Math.cos(a) * 0.745, y, Math.sin(a) * 0.745).project(camera));
  }
  const xs = points.map((p) => p.x / 2 + 0.5);
  const ys = points.map((p) => 0.5 - p.y / 2);
  const pad = 0.006;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

export async function photos(tracer: Tracer, { samples, scale, only, log }: Job): Promise<void> {
  const scene = new Scene();
  const set = globe(false);
  scene.add(table(), room(), set);
  const circuits = Object.entries(SWITCHES).filter(([name]) => !only.length || only.includes(name));
  const book = only.length
    ? await (await fetch('/public/photos/photos.json')).json()
    : { wide: {}, tall: {}, around: {} };
  const even = (x: number) => Math.round((x * scale) / 8) * 8;

  for (const kind of ['wide', 'tall'] as const) {
    const frame = FRAMES[kind];
    const [width, height] = kind === 'wide' ? [even(2240), even(1260)] : [even(1200), even(2000)];
    const lens = new StudioCamera(frame);
    const rect = around(new StudioCamera(frame, false));
    const close = new StudioCamera(frame, false);
    const { fullWidth, fullHeight, offsetX, offsetY } = close.view!;
    close.setViewOffset(
      fullWidth,
      fullHeight,
      offsetX + rect.x * fullWidth,
      offsetY + rect.y * fullHeight,
      rect.w * fullWidth,
      rect.h * fullHeight,
    );
    const baseWidth = even(1120);
    const baseHeight = even((1120 * rect.h * height) / (rect.w * width));
    for (const [name, on] of circuits) {
      switchOn(on);
      const photo = await tracer.shoot(scene, lens, width, height, samples);
      const foot = await tracer.shoot(scene, close, baseWidth, baseHeight, samples * 2);
      book[kind][name] = {
        photo: await print(`${kind}-${name}`, photo, 0.86),
        base: await print(`${kind}-base-${name}`, foot, 0.9),
      };
      await log(`${kind} ${name}`);
    }
    const mask = await tracer.shoot(silhouette(), close, baseWidth, baseHeight, samples * 2, false);
    await save(`public/photos/${kind}-base-mask.webp`, await negative(mask, 1, 1, 0.95));
    book[kind].base = rect;
  }

  scene.remove(set);
  const eye = new EquirectCamera();
  eye.position.set(0, GLOBE.center, 0);
  eye.updateMatrixWorld();
  for (const [name, on] of circuits) {
    if (name === 'village' || name === 'fair') continue;
    switchOn(on);
    const around = await tracer.shoot(scene, eye, even(1280), even(640), samples * 2);
    book.around[name] = await print(`around-${name}`, around, 0.86);
    await log(`around ${name}`);
  }
  await save('public/photos/photos.json', new Blob([JSON.stringify(book, null, 2)]));
}

async function print(name: string, picture: Picture, quality: number): Promise<number> {
  let top = 0;
  for (let i = 0; i < picture.data.length; i += 4)
    top = Math.max(top, picture.data[i], picture.data[i + 1], picture.data[i + 2]);
  top = Math.min(top, 40);
  await save(`public/photos/${name}.webp`, await negative(picture, top, 3, quality));
  return top;
}

/** The base in white over black, to cut it out of the photo. */
function silhouette(): Scene {
  const scene = new Scene();
  scene.background = new Color('#000000');
  const white = new MeshPhysicalMaterial({ color: '#000000', roughness: 1, emissive: '#ffffff' });
  const black = new MeshPhysicalMaterial({ color: '#000000', roughness: 1, specularIntensity: 0 });
  const paint = (object: Object3D, material: MeshPhysicalMaterial) => {
    object.traverse((child) =>
      (child as Mesh).isMesh ? ((child as Mesh).material = material) : null,
    );
    return object;
  };
  const whole: Group = globe(false);
  whole.children[0].removeFromParent();
  scene.add(paint(base(), white), paint(whole, black), paint(table(), black));
  return scene;
}
