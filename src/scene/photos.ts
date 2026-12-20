// The photos of the studio: one for each circuit of lights.
import { ClampToEdgeWrapping, LinearFilter, NoColorSpace, Texture } from 'three';
import { Lights } from '../app/domain/lights';
import { Kind, Rect } from './lens';

export const CIRCUITS = [
  'room',
  'fire',
  'candles',
  'treeA',
  'treeB',
  'partyA',
  'partyB',
  'village',
  'fair',
] as const;
export const AROUND_CIRCUITS = CIRCUITS.slice(0, 7);

type Circuit = (typeof CIRCUITS)[number];
type Scales = Record<Circuit, { photo: number; base: number }>;

export interface Album {
  scales: Scales;
  aroundScales: Record<Circuit, number>;
  base: Rect;
  photos: Texture[];
  bases: Texture[];
  around: Texture[];
  mask: Texture;
}

/** How much of each photo goes into the picture. */
export function weights(lights: Lights): number[] {
  const { room, fire, candles, treeA, treeB, partyA, partyB, homes, gold, colors, fairA, fairB } =
    lights;
  return [
    room,
    fire,
    candles,
    treeA,
    treeB,
    partyA,
    partyB,
    0.3 * homes + 0.35 * gold + 0.35 * colors,
    (fairA + fairB) / 2,
  ];
}

async function photo(url: string): Promise<Texture> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const image = await createImageBitmap(await response.blob(), {
    imageOrientation: 'flipY',
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  const texture = new Texture(image);
  texture.flipY = false;
  texture.colorSpace = NoColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

export async function openAlbum(kind: Kind, step: () => void): Promise<Album> {
  const get = async (name: string) => {
    const texture = await photo(`photos/${name}.webp`);
    step();
    return texture;
  };
  const book = await (await fetch('photos/photos.json')).json();
  const [mask, photos, bases, around] = await Promise.all([
    get(`${kind}-base-mask`),
    Promise.all(CIRCUITS.map((name) => get(`${kind}-${name}`))),
    Promise.all(CIRCUITS.map((name) => get(`${kind}-base-${name}`))),
    Promise.all(AROUND_CIRCUITS.map((name) => get(`around-${name}`))),
  ]);
  return {
    scales: book[kind],
    aroundScales: book.around,
    base: book[kind].base,
    photos,
    bases,
    around,
    mask,
  };
}

/** How many files `openAlbum` brings. */
export const PAGES = 1 + CIRCUITS.length * 2 + AROUND_CIRCUITS.length;
