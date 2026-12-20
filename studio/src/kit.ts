// Small modelling helpers. Every length in the studio is in decimetres: 1 = 10 cm.
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Euler,
  Group,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  Object3D,
  Quaternion,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Triple = readonly [number, number, number];

export interface Dice {
  (): number;
  between(low: number, high: number): number;
  pick<T>(list: readonly T[]): T;
}

/** The same seed always gives the same room. */
export function dice(seed: number): Dice {
  let state = seed >>> 0;
  const roll = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(roll, {
    between: (low: number, high: number) => low + (high - low) * roll(),
    pick: <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)],
  });
}

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export function matrix(at: Triple, turn: Triple = [0, 0, 0], scale: number | Triple = 1): Matrix4 {
  const size =
    typeof scale === 'number' ? v(scale, scale, scale) : v(...(scale as [number, number, number]));
  return new Matrix4().compose(
    v(...(at as [number, number, number])),
    new Quaternion().setFromEuler(new Euler(...turn)),
    size,
  );
}

export function place<T extends Object3D>(
  object: T,
  at: Triple,
  turn: Triple = [0, 0, 0],
  scale: number | Triple = 1,
): T {
  matrix(at, turn, scale).decompose(object.position, object.quaternion, object.scale);
  return object;
}

/** Points to the direction, with the local Y axis along it. */
export function along(from: Vector3, direction: Vector3, scale: Triple, roll = 0): Matrix4 {
  const spin = new Quaternion().setFromAxisAngle(v(0, 1, 0), roll);
  const turn = new Quaternion()
    .setFromUnitVectors(v(0, 1, 0), direction.clone().normalize())
    .multiply(spin);
  return new Matrix4().compose(from, turn, v(...(scale as [number, number, number])));
}

export function merge(parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(flat.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(name)) flat.deleteAttribute(name);
    }
    if (!flat.attributes['uv']) {
      flat.setAttribute(
        'uv',
        new BufferAttribute(new Float32Array(flat.attributes['position'].count * 2), 2),
      );
    }
    return flat;
  });
  const colored = plain.some((part) => part.attributes['color']);
  if (colored) plain.forEach((part) => part.attributes['color'] ?? paint(part, '#ffffff'));
  return mergeGeometries(plain);
}

export function paint(
  geometry: BufferGeometry,
  color: string | ((at: Vector3, index: number) => Color),
): BufferGeometry {
  const at = geometry.attributes['position'];
  const colors = new Float32Array(at.count * 3);
  const flat = typeof color === 'string' ? new Color(color) : null;
  const point = new Vector3();
  for (let i = 0; i < at.count; i++) {
    (
      flat ?? (color as (at: Vector3, index: number) => Color)(point.fromBufferAttribute(at, i), i)
    ).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

export function moved(
  geometry: BufferGeometry,
  at: Triple,
  turn: Triple = [0, 0, 0],
  scale: number | Triple = 1,
): BufferGeometry {
  return geometry.clone().applyMatrix4(matrix(at, turn, scale));
}

export function lathe(
  profile: readonly (readonly [number, number])[],
  segments = 96,
): BufferGeometry {
  return new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    segments,
  );
}

export function tube(
  points: Vector3[],
  radius: number,
  steps = 64,
  sides = 10,
  closed = false,
): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(points, closed), steps, radius, sides, closed);
}

export function copies(
  geometry: BufferGeometry,
  material: Material,
  places: Matrix4[],
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, places.length);
  places.forEach((at, i) => mesh.setMatrixAt(i, at));
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function group(...children: Object3D[]): Group {
  return new Group().add(...children);
}

export const solid = (geometry: BufferGeometry, material: Material) => new Mesh(geometry, material);

/** Turns the front of a panel to a point. */
export function facing<T extends Object3D>(panel: T, at: Triple, target: Triple, scale: Triple): T {
  place(panel, at, [0, 0, 0], scale);
  panel.lookAt(...(target as [number, number, number]));
  return panel;
}

/** A flat band that follows a path, as a satin ribbon does. */
export function band(
  points: Vector3[],
  width: number,
  side: (t: number) => Vector3,
  steps = 48,
  closed = false,
): BufferGeometry {
  const path = new CatmullRomCurve3(points, closed);
  const positions: number[] = [];
  const uvs: number[] = [];
  const faces: number[] = [];
  const thick = width * 0.02;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const center = path.getPoint(t);
    const across = side(t).clone().normalize();
    const up = path.getTangent(t).cross(across).normalize();
    // Two skins, so that the light does not cross the cloth.
    for (const skin of [1, -1]) {
      for (const edge of [-1, -0.33, 0.33, 1]) {
        const crown = (1 - edge * edge) * width * 0.04 + thick * skin;
        const p = center
          .clone()
          .addScaledVector(across, (edge * width) / 2)
          .addScaledVector(up, crown);
        positions.push(p.x, p.y, p.z);
        uvs.push((edge + 1) / 2, t);
      }
    }
    if (i === steps) continue;
    for (let k = 0; k < 2; k++) {
      for (let e = 0; e < 3; e++) {
        const a = i * 8 + k * 4 + e;
        const quad = k
          ? [a, a + 1, a + 8, a + 1, a + 9, a + 8]
          : [a, a + 8, a + 1, a + 1, a + 8, a + 9];
        faces.push(...quad);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
