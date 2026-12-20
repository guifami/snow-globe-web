// The studio's materials and lamps.
import { Color, DoubleSide, MeshPhysicalMaterial, MeshPhysicalNodeMaterial } from 'three/webgpu';
import {
  abs,
  color,
  float,
  floor,
  fract,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  positionWorld,
  sin,
  smoothstep,
  vec3,
} from 'three/tsl';

type Look = ConstructorParameters<typeof MeshPhysicalMaterial>[0];
const look = (options: Look) => new MeshPhysicalMaterial(options);
const metal = (tint: string, roughness: number) => look({ color: tint, metalness: 1, roughness });

export const PAINT = {
  gold: metal('#f2b551', 0.14),
  satinGold: metal('#e2a648', 0.36),
  brass: metal('#d9a14a', 0.2),
  steel: metal('#c8c8cc', 0.25),
  redGlass: look({
    color: '#a80512',
    metalness: 0.85,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  }),
  redMatte: look({ color: '#8c0410', metalness: 0.7, roughness: 0.42 }),
  greenGlass: look({
    color: '#0b4a2a',
    metalness: 0.85,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  }),
  pearl: look({
    color: '#efe6d8',
    metalness: 0.2,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  }),
  needle: look({
    color: '#1d5227',
    roughness: 0.42,
    sheen: 0.4,
    sheenColor: new Color('#5d8f55'),
    sheenRoughness: 0.5,
  }),
  needleLight: look({ color: '#3d7a36', roughness: 0.45 }),
  bark: look({ color: '#3a2415', roughness: 0.9 }),
  cone: look({ vertexColors: true, roughness: 0.75 }),
  wax: look({ color: '#f0e3c8', roughness: 0.42, sheen: 0.5, sheenColor: new Color('#ffd9a0') }),
  redWax: look({ color: '#8e0a12', roughness: 0.35 }),
  wick: look({ color: '#14100c', roughness: 1 }),
  redSatin: look({
    color: '#a3060f',
    roughness: 0.38,
    sheen: 1,
    sheenColor: new Color('#ff6a5a'),
    sheenRoughness: 0.35,
    side: DoubleSide,
  }),
  goldSatin: look({ color: '#c8913a', metalness: 0.65, roughness: 0.34, side: DoubleSide }),
  greenPaper: look({ color: '#0d3d26', roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.25 }),
  redPaper: look({ color: '#8f0711', roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.25 }),
  creamPaper: look({ color: '#e9dcc2', roughness: 0.55 }),
  cinnamon: look({ color: '#7a3d1b', roughness: 0.8 }),
  twine: look({ color: '#b08a55', roughness: 0.95 }),
  ginger: look({ color: '#8a4a1d', roughness: 0.85 }),
  icing: look({ color: '#f6f1e8', roughness: 0.5 }),
  snow: look({ color: '#f1f5fb', roughness: 0.75 }),
  wall: look({ color: '#10281f', roughness: 0.7 }),
  trim: look({ color: '#173429', roughness: 0.5 }),
  stone: look({ color: '#cbbfae', roughness: 0.6 }),
  soot: look({ color: '#17120f', roughness: 0.95 }),
  brick: look({ color: '#5c2c20', roughness: 0.92 }),
  log: look({ color: '#2b1a10', roughness: 0.95 }),
  floor: look({ color: '#3a2012', roughness: 0.32 }),
  beam: look({ color: '#2a170d', roughness: 0.7 }),
  curtain: look({
    color: '#6b0710',
    roughness: 0.8,
    sheen: 1,
    sheenColor: new Color('#d8433a'),
    sheenRoughness: 0.5,
    side: DoubleSide,
  }),
  rug: look({ color: '#6d0d12', roughness: 1 }),
  leather: look({ color: '#3b1a10', roughness: 0.4 }),
  wool: look({ color: '#b01018', roughness: 1 }),
  fluff: look({ color: '#efe9df', roughness: 1 }),
  candy: look({ vertexColors: true, roughness: 0.12, clearcoat: 1 }),
};

/** Old walnut, in wide boards, with its varnish worn by many Christmas dinners. */
export function walnut(): MeshPhysicalNodeMaterial {
  const board = float(1.55);
  const at = positionWorld;
  const row = at.z.div(board).add(0.18);
  const id = floor(row);
  const across = fract(row);
  const p = vec3(at.x.mul(0.16).add(id.mul(7.3)), at.z.mul(1.5), id.mul(3.1));
  const sway = mx_fractal_noise_float(p, 3, 2, 0.5, 1);
  const rings = sin(at.z.mul(11).add(sway.mul(9)).add(id.mul(4.7)))
    .mul(0.5)
    .add(0.5);
  const fibre = mx_noise_float(vec3(at.x.mul(1.1), at.z.mul(95), id))
    .mul(0.5)
    .add(0.5);
  const pores = smoothstep(
    0.62,
    0.86,
    mx_noise_float(vec3(at.x.mul(3.2), at.z.mul(150), id.add(9)))
      .mul(0.5)
      .add(0.5),
  );
  const gap = smoothstep(0.0, 0.012, across.min(across.oneMinus()));
  const tone = mx_noise_float(vec3(id.mul(5.31), id.mul(2.7), 1.5));

  const material = new MeshPhysicalNodeMaterial({
    roughness: 0.3,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
  });
  const base = mix(color('#2a130a'), color('#6b3a1c'), rings.mul(0.55).add(fibre.mul(0.45)));
  material.colorNode = base
    .mul(tone.mul(0.35).add(1))
    .mul(pores.mul(0.55).oneMinus())
    .mul(gap.mul(0.9).add(0.1));
  material.roughnessNode = float(0.26)
    .add(fibre.mul(0.12))
    .add(pores.mul(0.3))
    .add(abs(mx_fractal_noise_float(at.mul(0.9), 3, 2, 0.5, 1)).mul(0.16));
  return material;
}

/** The lights that the page can brighten, dim and blink apart from the others. */
export const CIRCUITS = [
  'room',
  'fire',
  'candles',
  'treeA',
  'treeB',
  'partyA',
  'partyB',
  'globe',
  'homes',
  'pine',
  'fair',
] as const;
export type Circuit = (typeof CIRCUITS)[number];

interface Lamp {
  circuit: Circuit;
  power: number;
  material: MeshPhysicalMaterial;
}
const lamps: Lamp[] = [];

export function lamp(circuit: Circuit, tint: string, power: number): MeshPhysicalMaterial {
  const known = lamps.find(
    (l) => l.circuit === circuit && l.power === power && l.material.name === tint,
  );
  if (known) return known.material;
  const material = look({
    color: '#000000',
    roughness: 1,
    emissive: new Color(tint),
    emissiveIntensity: power,
  });
  material.name = tint;
  lamps.push({ circuit, power, material });
  return material;
}

/** Turns on only these circuits. Light adds up, so the page can mix the photos of each one. */
export function switchOn(on: readonly Circuit[]): void {
  for (const { circuit, power, material } of lamps)
    material.emissiveIntensity = on.includes(circuit) ? power : 0;
}
