import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  BoxGeometry,
} from 'three/webgpu';
import { along, Dice, tube, v } from '../kit';
import { starShape } from '../props';
import { Clay, Finish } from './clay';

const SNOW: Finish = { color: '#f3f7fd', gloss: 0.3 };

/** One skirt of branches, with pointed tips that droop under the snow. */
function skirt(
  radius: number,
  height: number,
  tips: number,
  rings: number,
  roll: Dice,
): BufferGeometry {
  const spokes = tips * 4;
  const positions: number[] = [];
  const faces: number[] = [];
  const reach = Array.from({ length: tips }, () => roll.between(0.86, 1.08));
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    for (let j = 0; j <= spokes; j++) {
      const a = (j / spokes) * Math.PI * 2;
      const tip = Math.floor((j % spokes) / 4);
      const near = [1, 0.8, 0.66, 0.8][j % 4];
      const r = radius * t * (1 - (1 - near) * t ** 1.5) * (j % 4 === 0 ? reach[tip] : 1);
      const y =
        height * (1 - t ** 0.82) -
        (j % 4 === 0 ? 0.12 : 0) * height * t * t +
        (j % 4 === 2 ? 0.1 * height * t : 0);
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      if (i < rings && j < spokes) {
        const p = i * (spokes + 1) + j;
        faces.push(p, p + 1, p + spokes + 1, p + 1, p + spokes + 2, p + spokes + 1);
      }
    }
  }
  // The dark underside.
  const top = positions.length / 3;
  for (let i = 0; i < top; i++)
    positions.push(
      positions[i * 3] * 0.96,
      positions[i * 3 + 1] - height * 0.09,
      positions[i * 3 + 2] * 0.96,
    );
  for (let i = 0, n = faces.length; i < n; i += 3)
    faces.push(faces[i] + top, faces[i + 2] + top, faces[i + 1] + top);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

const DARK = new Color('#0f3a20');
const LIGHT = new Color('#2d6b35');
const WHITE = new Color('#f1f6fc');

/** Snow rests where the branch looks up, more on some than on others. */
function frosted(amount: number, seed: number) {
  const mix = new Color();
  return (p: Vector3, n: Vector3) => {
    const spots =
      Math.sin(p.x * 61 + seed) * Math.sin(p.z * 57 + seed * 2) * Math.sin(p.y * 83 + seed);
    const snow = Math.max(0, Math.min(1, (n.y - 0.42 + spots * 0.5) * 2.4 * amount));
    return mix
      .copy(DARK)
      .lerp(LIGHT, 0.5 + 0.5 * Math.sin(p.x * 120 + p.z * 90 + p.y * 70))
      .lerp(WHITE, snow);
  };
}

export function pine(height: number, roll: Dice): Clay {
  const clay = new Clay();
  const wide = height * roll.between(0.25, 0.31);
  clay.put(
    new CylinderGeometry(height * 0.03, height * 0.04, height * 0.2, 7),
    { color: '#4a2f1d' },
    [0, height * 0.06, 0],
  );
  const tiers = 5;
  const color = frosted(roll.between(0.9, 1.5), roll() * 9);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    clay.put(
      skirt(wide * (1 - t * 0.78), height * 0.3, 9, 3, roll),
      { color, gloss: 0.2 },
      [0, height * (0.12 + t * 0.64), 0],
      [0, roll() * 3, 0],
    );
  }
  return clay;
}

/** The tree of the square: the heart of the globe. */
export function greatTree(height: number, wide: number, roll: Dice): Clay {
  const clay = new Clay();
  clay.put(new CylinderGeometry(0.016, 0.024, height * 0.3, 12), { color: '#4a2f1d' }, [
    0,
    height * 0.08,
    0,
  ]);
  const tiers = 21;
  const color = frosted(0.42, 2);
  const radius = (t: number) => wide * (1 - t) ** 0.9 + 0.012;
  const needle = new ConeGeometry(0.0013, 0.024, 3, 1, true).translate(0, 0.012, 0);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const r = radius(t);
    const y = height * (0.09 + t * 0.85);
    clay.put(
      skirt(r * 0.95, height * 0.12, Math.round(40 - t * 27), 4, roll),
      { color, gloss: 0.2 },
      [0, y, 0],
      [0, roll() * 3, 0],
    );
    const tufts = Math.round(96 * (1 - t) + 12);
    for (let k = 0; k < tufts; k++) {
      const a = roll() * Math.PI * 2;
      const far = roll.between(0.62, 0.95);
      const out = v(Math.cos(a), roll.between(-0.55, 0.3), Math.sin(a));
      const at = v(
        Math.cos(a) * r * far,
        y + height * 0.12 * (1 - far ** 0.82) + roll.between(-0.004, 0.006),
        Math.sin(a) * r * far,
      );
      for (let n = 0; n < 4; n++) {
        const lean = out
          .clone()
          .add(v(roll.between(-0.75, 0.75), roll.between(-0.3, 0.6), roll.between(-0.75, 0.75)));
        clay.add(
          needle,
          { color: roll.pick(['#1c5229', '#143f22', '#2f6e35', '#5f9a58']) },
          along(at, lean, [1, 1, 1]),
        );
      }
    }
  }
  const lamps = 190;
  for (let i = 0; i < lamps; i++) {
    const t = (i / lamps) ** 1.2 * 0.97;
    const a = i * 0.41;
    const r = radius(t) * 0.97;
    const at: [number, number, number] = [
      Math.cos(a) * r,
      height * (0.105 + t * 0.83),
      Math.sin(a) * r,
    ];
    const gold = i % 2 === 0;
    const tint = gold ? '#ffb347' : ['#ff2b22', '#35e36a', '#4a8cff', '#ff5ad0'][(i >> 1) % 4];
    clay.put(
      new SphereGeometry(0.0046, 8, 6),
      { color: tint, glow: gold ? 'treeGold' : 'treeColor' },
      at,
    );
  }
  for (let i = 0; i < 74; i++) {
    const t = roll() ** 1.3 * 0.9;
    const a = i * 2.39996;
    const r = radius(t) * 0.95;
    const size = 0.0115 * (1 - t * 0.45);
    clay.put(
      new SphereGeometry(size, 14, 10),
      { color: roll.pick(['#c20d18', '#e8b04a', '#f1e9dc', '#c20d18', '#e8b04a']), gloss: 1 },
      [Math.cos(a) * r, height * (0.085 + t * 0.83), Math.sin(a) * r],
    );
  }
  // A golden ribbon winds around it.
  const turns = 5.2;
  const path = Array.from({ length: 90 }, (_, i) => {
    const t = (i / 89) * 0.93;
    const a = -t * turns * Math.PI * 2;
    const r = radius(t) * 1.0 + 0.002;
    return v(
      Math.cos(a) * r,
      height * (0.1 + t * 0.83) + Math.sin(i * 1.4) * 0.004,
      Math.sin(a) * r,
    );
  });
  clay.add(tube(path, 0.0034, 420, 5), { color: '#f0bd57', gloss: 1 });
  const star = new ExtrudeGeometry(starShape(5, 0.042, 0.018, 0.05), {
    depth: 0.006,
    bevelEnabled: true,
    bevelSize: 0.002,
    bevelThickness: 0.005,
    bevelSegments: 2,
  }).translate(0, 0, -0.003);
  clay.put(star, { color: '#ffd27a', glow: 'star' }, [0, height * 1.015, 0]);
  return clay;
}

export function snowman(): Clay {
  const clay = new Clay();
  const ball = (r: number) => new SphereGeometry(r, 22, 16);
  clay
    .put(ball(0.026), SNOW, [0, 0.021, 0])
    .put(ball(0.0195), SNOW, [0, 0.057, 0])
    .put(ball(0.0145), SNOW, [0, 0.085, 0]);
  clay.put(
    new ConeGeometry(0.0028, 0.016, 8).rotateX(Math.PI / 2),
    { color: '#e8701a' },
    [0, 0.085, 0.021],
  );
  const coal: Finish = { color: '#15120f', gloss: 0.6 };
  for (const s of [1, -1]) {
    clay.put(ball(0.0019), coal, [s * 0.005, 0.0895, 0.0133]);
    clay.add(
      tube(
        [v(s * 0.017, 0.06, 0), v(s * 0.033, 0.071, 0.003), v(s * 0.042, 0.083, 0.004)],
        0.0013,
        10,
        5,
      ),
      { color: '#4a2f1d' },
    );
  }
  for (const y of [0.05, 0.059, 0.067]) clay.put(ball(0.0018), coal, [0, y, 0.0192]);
  clay.put(
    new TorusGeometry(0.0125, 0.004, 8, 24).rotateX(Math.PI / 2),
    { color: '#c20d18' },
    [0, 0.0735, 0],
  );
  clay.put(
    new BoxGeometry(0.007, 0.022, 0.004, 1, 4, 1),
    { color: '#c20d18' },
    [0.008, 0.062, 0.0165],
    [0.25, 0.2, 0.1],
  );
  clay.put(new CylinderGeometry(0.0165, 0.0165, 0.002, 20), coal, [0, 0.096, 0]);
  clay.put(new CylinderGeometry(0.0105, 0.0098, 0.018, 20), coal, [0, 0.105, 0]);
  clay.put(new CylinderGeometry(0.0107, 0.0107, 0.004, 20), { color: '#c20d18' }, [0, 0.0995, 0]);
  return clay;
}

export function parcel(size: number, color: string, cloth: string): Clay {
  const clay = new Clay();
  const h = size * 0.85;
  clay.put(new BoxGeometry(size, h, size, 2, 2, 2), { color, gloss: 0.6 }, [0, h / 2, 0]);
  clay.put(new BoxGeometry(size * 0.16, h * 1.02, size * 1.02), { color: cloth, gloss: 0.9 }, [
    0,
    h / 2,
    0,
  ]);
  clay.put(new BoxGeometry(size * 1.02, h * 1.02, size * 0.16), { color: cloth, gloss: 0.9 }, [
    0,
    h / 2,
    0,
  ]);
  for (const s of [1, -1])
    clay.put(
      new TorusGeometry(size * 0.14, size * 0.045, 6, 14),
      { color: cloth, gloss: 0.9 },
      [s * size * 0.14, h + size * 0.08, 0],
      [0.3, 0, s * 0.7],
    );
  return clay;
}
