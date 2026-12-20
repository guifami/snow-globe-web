// Reads the miniatures that the studio fired.
import { BufferAttribute, BufferGeometry } from 'three';

export interface Spots {
  rail: { radius: number; y: number };
  pond: { at: [number, number, number]; radius: number };
  wheel: { at: [number, number, number]; turn: number; radius: number };
}

interface Header {
  count: number;
  corners: number;
  range: number;
  brightest: { homes: number; pine: number; fair: number; sky: number };
  spots?: Spots;
  names?: Record<string, [number, number]>;
}

export interface Model {
  header: Header;
  geometry: BufferGeometry;
}

export async function readModel(url: string): Promise<Model> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const file = await unzip(await response.arrayBuffer());
  const size = new Uint32Array(file, 0, 1)[0];
  const header: Header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size)));
  const { count } = header;
  let at = 4 + size;
  const take = <T>(
    Kind: new (file: ArrayBuffer, at: number, length: number) => T,
    length: number,
    bytes: number,
  ): T => {
    const part = new Kind(file, at, length);
    at += length * bytes;
    return part;
  };
  const geometry = new BufferGeometry();
  geometry.setAttribute('place', new BufferAttribute(take(Int16Array, count * 4, 2), 4));
  geometry.setAttribute('facing', new BufferAttribute(take(Int8Array, count * 4, 1), 4, true));
  geometry.setAttribute('paint', new BufferAttribute(take(Uint8Array, count * 4, 1), 4, true));
  geometry.setAttribute('warm', new BufferAttribute(take(Uint8Array, count * 4, 1), 4, true));
  geometry.setAttribute('party', new BufferAttribute(take(Uint8Array, count * 4, 1), 4, true));
  // The file has the step from each corner to the next one.
  const steps = take(Int32Array, header.corners, 4);
  const index = new Uint32Array(steps.length);
  let corner = 0;
  for (let i = 0; i < steps.length; i++) index[i] = corner += steps[i];
  geometry.setIndex(new BufferAttribute(index, 1));
  return { header, geometry };
}

/** Some servers unzip on their own, so the first bytes tell if there is still something to do. */
async function unzip(file: ArrayBuffer): Promise<ArrayBuffer> {
  const [a, b] = new Uint8Array(file, 0, 2);
  if (a !== 0x1f || b !== 0x8b) return file;
  return new Response(
    new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer();
}
