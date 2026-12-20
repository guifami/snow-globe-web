// Computes how much light reaches each point of the miniatures, so that the page does not have to.
import {
  Camera,
  Color,
  DataTexture,
  FloatType,
  NearestFilter,
  RGBAFormat,
  Scene,
} from 'three/webgpu';
import { texture, uniform } from 'three/tsl';
import { rayStruct, wgslTagFn } from 'three-mesh-bvh/webgpu';
import { Matrix4, Vector3 } from 'three/webgpu';
import { dice, matrix } from '../kit';
import { Circuit, switchOn } from '../paint';
import type { Tracer } from '../tracer';
import { Clay, Fired } from './clay';
import { movers, village } from './village';

const COLUMNS = 512;
const LIFT = 0.0012;

/** Each point of the photo looks at one point of the model, from very close. */
class PointCamera extends Camera {
  private readonly from: DataTexture;
  private readonly towards: DataTexture;
  readonly rows: number;

  constructor(fired: Fired) {
    super();
    const count = fired.position.length / 3;
    this.rows = Math.ceil(count / COLUMNS);
    const from = new Float32Array(COLUMNS * this.rows * 4);
    const towards = new Float32Array(COLUMNS * this.rows * 4);
    const { position, normal, index } = fired;
    const done = new Uint8Array(count);
    const roll = dice(1);
    const corner = [0, 1, 2].map(() => new Vector3());
    const p = new Vector3();
    const n = new Vector3();
    const flat = new Vector3();
    for (let face = 0; face < index.length; face += 3) {
      for (let k = 0; k < 3; k++) {
        const i = index[face + k];
        if (done[i]) continue;
        // A little inside its triangle: exactly at the corner the ray could pass between two of them.
        corner.forEach((c, j) => c.fromArray(position, index[face + ((k + j) % 3)] * 3));
        const a = 0.12 + roll() * 0.1;
        p.copy(corner[0])
          .multiplyScalar(1 - 2 * a)
          .addScaledVector(corner[1], a)
          .addScaledVector(corner[2], a);
        flat.copy(corner[1]).sub(corner[0]).cross(corner[2].clone().sub(corner[0]));
        if (flat.lengthSq() < 1e-18) continue;
        flat.normalize();
        n.fromArray(normal, i * 3);
        if (flat.dot(n) < 0) flat.negate();
        n.add(flat).normalize();
        done[i] = 1;
        from.set([p.x + n.x * LIFT, p.y + n.y * LIFT, p.z + n.z * LIFT, 1], i * 4);
        towards.set([-n.x, -n.y, -n.z, 0], i * 4);
      }
    }
    this.from = data(from, this.rows);
    this.towards = data(towards, this.rows);
  }

  getCameraRayFn() {
    const from = texture(this.from);
    const towards = texture(this.towards);
    const still = uniform(0);
    const fn = wgslTagFn /* wgsl */ `
      fn getPointRay( pixel: vec2u, sample: vec2f, resolution: vec2f, ray: ptr<function, ${rayStruct}> ) -> bool {
        let start = textureLoad( ${from}, vec2i( pixel ), 0 );
        ray.origin = start.xyz + vec3f( ${still} );
        ray.direction = textureLoad( ${towards}, vec2i( pixel ), 0 ).xyz;
        ray.maxDist = 0.0;
        return start.w > 0.5;
      }
    `;
    const getRayOriginBounds = (target: any, toWorld: Matrix4) => {
      toWorld.identity();
      return target.set(new Vector3(-9, -9, -9), new Vector3(9, 9, 9));
    };
    return { fn, update: () => false, getRayOriginBounds };
  }
}

function data(values: Float32Array, rows: number): DataTexture {
  const map = new DataTexture(values, COLUMNS, rows, RGBAFormat, FloatType);
  map.minFilter = map.magFilter = NearestFilter;
  map.needsUpdate = true;
  return map;
}

/** Light that arrives, without the paint: RGB for each point. */
async function measure(
  tracer: Tracer,
  scene: Scene,
  fired: Fired,
  samples: number,
): Promise<Float32Array> {
  const camera = new PointCamera(fired);
  const { data: seen } = await tracer.shoot(scene, camera, COLUMNS, camera.rows, samples, false);
  const count = fired.position.length / 3;
  const light = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // The tracer counts the rows from below, and the picture comes out from above.
    const row = camera.rows - 1 - Math.floor(i / COLUMNS);
    const pixel = (row * COLUMNS + (i % COLUMNS)) * 4;
    for (let c = 0; c < 3; c++)
      light[i * 3 + c] = fired.glow[i]
        ? 0
        : seen[pixel + c] / Math.max(0.03, fired.color[i * 3 + c]);
  }
  return light;
}

export interface Lit extends Fired {
  homes: Float32Array;
  pine: Float32Array;
  fair: Float32Array;
  sky: Float32Array;
}

export async function bakeVillage(
  tracer: Tracer,
  samples: number,
  log: (text: string) => Promise<unknown>,
): Promise<Lit> {
  const clay = village();
  const fired = clay.fire();
  await log(`${fired.position.length / 3} points, ${fired.index.length / 3} faces`);
  const scene = new Scene();
  scene.add(clay.model());
  const only = async (circuit: Circuit) => {
    switchOn([circuit]);
    const light = await measure(tracer, scene, fired, samples);
    await log(circuit);
    return light;
  };
  const homes = await only('homes');
  const pine = await only('pine');
  const fair = await only('fair');
  switchOn([]);
  scene.environment = new Color('#ffffff') as any;
  const sky = await measure(tracer, scene, fired, samples / 2);
  return { ...fired, homes, pine, fair, sky };
}

/** The moving pieces go anywhere, so they only know how much sky each point sees. */
export async function bakeMovers(
  tracer: Tracer,
  samples: number,
): Promise<{ lit: Lit; names: Record<string, [number, number]> }> {
  const all = new Clay();
  const names: Record<string, [number, number]> = {};
  const homes: [number, number, number][] = [];
  let face = 0;
  let x = 0;
  for (const [name, clay] of Object.entries(movers())) {
    const { index } = clay.fire();
    names[name] = [face, index.length];
    face += index.length;
    all.join(clay, matrix([x, 0, 0]));
    homes.push([x, 0, 0]);
    x += 1;
  }
  const fired = all.fire();
  const scene = new Scene();
  scene.add(all.model());
  switchOn([]);
  scene.environment = new Color('#ffffff') as any;
  const sky = await measure(tracer, scene, fired, samples);
  for (let i = 0; i < fired.position.length; i += 3)
    fired.position[i] -= Math.round(fired.position[i]);
  const none = new Float32Array(fired.position.length);
  return { lit: { ...fired, homes: none, pine: none, fair: none, sky }, names };
}

const RANGE = 0.7;
/** Next to a lamp the light goes up without end. More than this is white anyway. */
const BRIGHTEST = { homes: 24, pine: 40, fair: 40, sky: 1.4 };

/** Packs everything in 24 bytes for each point, one kind of value after the other, which zips better. */
export function pack(lit: Lit, extra: object): ArrayBuffer {
  const count = lit.position.length / 3;
  const place = new Int16Array(count * 4);
  const normal = new Int8Array(count * 4);
  const color = new Uint8Array(count * 4);
  const warm = new Uint8Array(count * 4);
  const party = new Uint8Array(count * 4);
  const root = (value: number, top: number) =>
    Math.round(Math.cbrt(Math.min(1, Math.max(0, value / top))) * 255);
  for (let i = 0; i < count; i++) {
    const at = i * 4;
    const k = i * 3;
    for (let c = 0; c < 3; c++) {
      place[at + c] = Math.round((lit.position[k + c] / RANGE) * 32767);
      normal[at + c] = Math.round(lit.normal[k + c] * 127);
      color[at + c] = Math.round(Math.sqrt(lit.color[k + c]) * 255);
      warm[at + c] = root(lit.pine[k + c], BRIGHTEST.pine);
      party[at + c] = root(lit.fair[k + c], BRIGHTEST.fair);
    }
    place[at + 3] = lit.glow[i] * 256 + Math.round(lit.gloss[i] * 255);
    color[at + 3] = root((lit.sky[k] + lit.sky[k + 1] + lit.sky[k + 2]) / 3, BRIGHTEST.sky);
    warm[at + 3] = root(
      lit.homes[k] * 0.4 + lit.homes[k + 1] * 0.4 + lit.homes[k + 2] * 0.2,
      BRIGHTEST.homes,
    );
  }
  // Neighbor triangles use neighbor points: the steps are smaller than the numbers.
  const steps = new Int32Array(lit.index.length);
  for (let i = 0; i < steps.length; i++) steps[i] = lit.index[i] - (i ? lit.index[i - 1] : 0);

  const text = JSON.stringify({
    count,
    corners: lit.index.length,
    range: RANGE,
    brightest: BRIGHTEST,
    ...extra,
  });
  const header = new TextEncoder().encode(text.padEnd(Math.ceil(text.length / 4) * 4));
  const parts = [
    new Uint32Array([header.length]),
    header,
    place,
    normal,
    color,
    warm,
    party,
    steps,
  ];
  const file = new Uint8Array(parts.reduce((sum, part) => sum + part.byteLength, 0));
  let at = 0;
  for (const part of parts) {
    file.set(new Uint8Array(part.buffer, part.byteOffset, part.byteLength), at);
    at += part.byteLength;
  }
  return file.buffer;
}
