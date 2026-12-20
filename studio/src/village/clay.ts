// What the miniatures are made of: painted points, each one knowing which lamp it belongs to, if any.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Vector3,
} from 'three/webgpu';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { matrix, Triple } from '../kit';
import { Circuit, lamp } from '../paint';

/** The lamps of the village. The page blinks each kind in its own way. */
export const GLOWS = [
  'none',
  'window',
  'lantern',
  'treeGold',
  'treeColor',
  'star',
  'partyA',
  'partyB',
  'flame',
] as const;
export type Glow = (typeof GLOWS)[number];

const CIRCUIT: Record<Exclude<Glow, 'none'>, Circuit> = {
  window: 'homes',
  lantern: 'homes',
  flame: 'homes',
  treeGold: 'pine',
  treeColor: 'pine',
  star: 'pine',
  partyA: 'fair',
  partyB: 'fair',
};
const POWER: Record<Exclude<Glow, 'none'>, number> = {
  window: 5,
  lantern: 34,
  flame: 10,
  treeGold: 42,
  treeColor: 42,
  star: 16,
  partyA: 42,
  partyB: 42,
};

export interface Finish {
  color: string | ((at: Vector3, normal: Vector3) => Color);
  glow?: Glow;
  /** 0 for plaster, 1 for enamel. */
  gloss?: number;
}

interface Piece {
  geometry: BufferGeometry;
  /** The paint of each point, dry: it goes along when the piece moves. */
  tint: Float32Array;
  finish: Finish;
}

export class Clay {
  private readonly pieces: Piece[] = [];

  add(geometry: BufferGeometry, finish: Finish, at: Matrix4 | null = null): this {
    const own = geometry.index ? geometry.clone() : mergeVertices(geometry.clone());
    if (at) own.applyMatrix4(at);
    this.pieces.push({ geometry: own, finish, tint: coat(own, finish) });
    return this;
  }

  put(
    geometry: BufferGeometry,
    finish: Finish,
    at: Triple,
    turn: Triple = [0, 0, 0],
    scale: number | Triple = 1,
  ): this {
    return this.add(geometry, finish, matrix(at, turn, scale));
  }

  /** Brings another miniature in, moved. */
  join(other: Clay, at: Matrix4): this {
    for (const { geometry, finish, tint } of other.pieces)
      this.pieces.push({ geometry: geometry.clone().applyMatrix4(at), finish, tint });
    return this;
  }

  /** Everything in one list of points, which is how the page draws it. */
  fire(): Fired {
    const total = this.pieces.reduce(
      (sum, { geometry }) => sum + geometry.attributes['position'].count,
      0,
    );
    const faces = this.pieces.reduce((sum, { geometry }) => sum + geometry.index!.count, 0);
    const fired: Fired = {
      position: new Float32Array(total * 3),
      normal: new Float32Array(total * 3),
      color: new Float32Array(total * 3),
      glow: new Uint8Array(total),
      gloss: new Float32Array(total),
      index: new Uint32Array(faces),
    };
    let first = 0;
    let face = 0;
    const p = new Vector3();
    const n = new Vector3();
    for (const { geometry, finish, tint } of this.pieces) {
      const { position, normal } = geometry.attributes;
      fired.color.set(tint, first * 3);
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).toArray(fired.position, (first + i) * 3);
        n.fromBufferAttribute(normal, i)
          .normalize()
          .toArray(fired.normal, (first + i) * 3);
        fired.glow[first + i] = GLOWS.indexOf(finish.glow ?? 'none');
        fired.gloss[first + i] = finish.gloss ?? 0.15;
      }
      const index = geometry.index!;
      for (let i = 0; i < index.count; i++) fired.index[face + i] = index.getX(i) + first;
      first += position.count;
      face += index.count;
    }
    return fired;
  }

  /** The same thing as meshes, for the ray tracer. */
  model(): Group {
    const group = new Group();
    const plain = this.pieces.filter(({ finish }) => !finish.glow || finish.glow === 'none');
    const body = new Clay();
    body.pieces.push(...plain);
    group.add(new Mesh(toGeometry(body.fire()), PLASTER));
    const lit = new Map<MeshPhysicalMaterial, Clay>();
    for (const piece of this.pieces) {
      const { glow, color } = piece.finish;
      if (!glow || glow === 'none') continue;
      const material = lamp(CIRCUIT[glow], color as string, POWER[glow]);
      const clay = lit.get(material) ?? new Clay();
      clay.pieces.push(piece);
      lit.set(material, clay);
    }
    for (const [material, clay] of lit) group.add(new Mesh(toGeometry(clay.fire()), material));
    return group;
  }
}

function coat(geometry: BufferGeometry, { color }: Finish): Float32Array {
  const { position, normal } = geometry.attributes;
  const tint = new Float32Array(position.count * 3);
  const flat = typeof color === 'string' ? new Color(color) : null;
  const p = new Vector3();
  const n = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    n.fromBufferAttribute(normal, i).normalize();
    (flat ?? (color as (a: Vector3, b: Vector3) => Color)(p, n)).toArray(tint, i * 3);
  }
  return tint;
}

export interface Fired {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  glow: Uint8Array;
  gloss: Float32Array;
  index: Uint32Array;
}

const PLASTER = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62 });

export function toGeometry(fired: Fired): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(fired.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(fired.normal, 3));
  geometry.setAttribute('color', new BufferAttribute(fired.color, 3));
  geometry.setAttribute(
    'uv',
    new BufferAttribute(new Float32Array((fired.position.length / 3) * 2), 2),
  );
  geometry.setIndex(new BufferAttribute(fired.index, 1));
  return geometry;
}
