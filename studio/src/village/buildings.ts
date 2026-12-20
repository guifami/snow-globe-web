import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import { Dice, lathe, matrix, Triple, tube, v } from '../kit';
import { Clay, Finish, Glow } from './clay';

const SNOW: Finish = { color: '#f3f7fd', gloss: 0.3 };
const WHITE: Finish = { color: '#efe8da' };
const PARTY = ['#ff2b22', '#ffc445', '#35e36a', '#4a8cff'];

const box = (w: number, h: number, d: number, sw = 1, sh = 1, sd = 1) =>
  new BoxGeometry(w, h, d, sw, sh, sd);

/** The triangle of wall under a roof. */
function gable(w: number, h: number, d: number): BufferGeometry {
  const steps = 5;
  const positions: number[] = [];
  const faces: number[] = [];
  for (const side of [1, -1]) {
    const first = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const y = (i / steps) * h;
      const half = (w / 2) * (1 - i / steps);
      for (let j = 0; j <= 4; j++) positions.push((j / 2 - 1) * half * side, y, (side * d) / 2);
    }
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < 4; j++) {
        const a = first + i * 5 + j;
        faces.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

/** A blanket of snow over a slope, thick and uneven, that hangs over the edge. */
function blanket(length: number, depth: number, thick: number, roll: Dice): BufferGeometry {
  const geometry = new BoxGeometry(length, thick, depth, 10, 2, 14);
  const at = geometry.attributes['position'] as BufferAttribute;
  const phase = roll() * 6;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) / length;
    const z = at.getZ(i) / depth;
    const puff = 1 - Math.max(Math.abs(x) * 2, Math.abs(z) * 2) ** 6;
    const wave = Math.sin(z * 17 + phase) * 0.5 + Math.sin(z * 31 + phase * 2) * 0.3;
    at.setY(i, at.getY(i) > 0 ? thick * (0.15 + 0.6 * puff) + thick * 0.12 * wave : at.getY(i));
    if (x > 0.45) at.setX(i, at.getX(i) + wave * thick * 0.5);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function windowAt(
  clay: Clay,
  at: Triple,
  turn: number,
  w: number,
  h: number,
  frame: Finish = WHITE,
): void {
  const place = (x: number, y: number, z: number) =>
    matrix(at, [0, turn, 0]).multiply(matrix([x, y, z]));
  const bar = w * 0.11;
  clay.add(box(w, h, 0.002, 2, 2, 1), { color: '#ffb454', glow: 'window' }, place(0, 0, 0.0012));
  clay.add(box(w + bar * 2, bar, 0.006), frame, place(0, h / 2 + bar / 2, 0.003));
  clay.add(box(w + bar * 3.4, bar * 1.3, 0.011), frame, place(0, -h / 2 - bar / 2, 0.005));
  clay.add(box(bar, h, 0.006), frame, place(-w / 2 - bar / 2, 0, 0.003));
  clay.add(box(bar, h, 0.006), frame, place(w / 2 + bar / 2, 0, 0.003));
  clay.add(box(bar * 0.55, h, 0.004), frame, place(0, 0, 0.003));
  clay.add(box(w, bar * 0.55, 0.004), frame, place(0, h * 0.08, 0.003));
  clay.add(
    new SphereGeometry(1, 8, 5),
    SNOW,
    place(0, -h / 2 + bar * 0.2, 0.007).multiply(
      matrix([0, 0, 0], [0, 0, 0], [w * 0.6, bar * 0.55, 0.005]),
    ),
  );
}

export interface HouseLook {
  wall: string;
  roof: string;
  door: string;
  w: number;
  d: number;
  h: number;
  peak: number;
  timber?: boolean;
  shutters?: string;
  dormer?: boolean;
  shop?: boolean;
}

/** A little house. The door looks to +Z, which in the village is the glass. */
export function house(look: HouseLook, roll: Dice): Clay {
  const { w, d, h, peak } = look;
  const clay = new Clay();
  const wall: Finish = { color: look.wall };
  clay.put(box(w, h + 0.05, d, 8, 7, 8), wall, [0, h / 2 - 0.025, 0]);
  clay.put(gable(w, peak, d), wall, [0, h, 0]);
  clay.put(box(w + 0.008, 0.012, d + 0.008), { color: '#6d6259' }, [0, 0.002, 0]);

  const slope = Math.atan2(peak, w / 2);
  const side = Math.hypot(peak, w / 2) + 0.018;
  for (const s of [1, -1]) {
    const middle: Triple = [
      (s * (w / 2 + 0.012 * Math.cos(slope))) / 2 + s * 0.002,
      h + peak / 2 - 0.002,
      0,
    ];
    clay.put(box(side, 0.008, d + 0.026, 6, 1, 8), { color: look.roof, gloss: 0.25 }, middle, [
      0,
      0,
      -s * slope,
    ]);
    const up = v(Math.sin(slope) * s, Math.cos(slope), 0).multiplyScalar(0.0085);
    clay.put(
      blanket(side * 0.98, d + 0.024, 0.013, roll),
      SNOW,
      [middle[0] + up.x, middle[1] + up.y, 0],
      [0, s < 0 ? Math.PI : 0, s < 0 ? -slope : -slope],
    );
    // Icicles and a string of lamps under the eaves.
    const eave = v(s * (w / 2 + 0.014), h - 0.008, 0);
    for (let i = 0; i < 9; i++) {
      const z = (i / 8 - 0.5) * d;
      clay.put(
        new ConeGeometry(0.0022, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0),
        { color: '#d5e6f5', gloss: 1 },
        [eave.x, eave.y, z + roll.between(-0.004, 0.004)],
        [0, 0, 0],
        [1, roll.between(0.006, 0.02), 1],
      );
    }
  }
  clay.put(new CylinderGeometry(0.009, 0.009, d + 0.026, 10).rotateX(Math.PI / 2), SNOW, [
    0,
    h + peak + 0.008,
    0,
  ]);
  for (const front of [1, -1]) {
    for (let i = 0; i <= 12; i++) {
      const t = i / 12 - 0.5;
      const glow: Glow = i % 2 ? 'partyA' : 'partyB';
      const y = h + peak * (1 - Math.abs(t) * 2) - 0.006;
      clay.put(new SphereGeometry(0.0034, 7, 5), { color: PARTY[i % 4], glow }, [
        t * (w + 0.02),
        y,
        front * (d / 2 + 0.016),
      ]);
    }
  }

  const chimney: Triple = [w * 0.24, h + peak * 0.72, -d * 0.2];
  clay.put(box(0.024, 0.06, 0.024, 2, 4, 2), { color: '#7a4232' }, chimney);
  clay.put(box(0.03, 0.007, 0.03), { color: '#5c3227' }, [
    chimney[0],
    chimney[1] + 0.03,
    chimney[2],
  ]);
  clay.put(
    new SphereGeometry(0.0165, 12, 8),
    SNOW,
    [chimney[0], chimney[1] + 0.035, chimney[2]],
    [0, 0, 0],
    [1, 0.45, 1],
  );

  const front = d / 2;
  const doorH = h * 0.58;
  const doorX = look.shop ? w * 0.28 : 0;
  clay.put(box(0.033, doorH, 0.004, 2, 3, 1), { color: look.door, gloss: 0.6 }, [
    doorX,
    doorH / 2,
    front + 0.002,
  ]);
  clay.put(box(0.042, 0.005, 0.009), WHITE, [doorX, doorH + 0.002, front + 0.004]);
  for (const s of [1, -1])
    clay.put(box(0.0045, doorH, 0.007), WHITE, [doorX + s * 0.0188, doorH / 2, front + 0.003]);
  clay.put(new TorusGeometry(0.0085, 0.0034, 7, 18), { color: '#1d5c2e' }, [
    doorX,
    doorH * 0.68,
    front + 0.006,
  ]);
  clay.put(new SphereGeometry(0.003, 8, 6), { color: '#c30f1a', gloss: 0.8 }, [
    doorX,
    doorH * 0.68 - 0.0085,
    front + 0.009,
  ]);
  clay.put(box(0.05, 0.007, 0.022, 3, 1, 2), { color: '#8b8178' }, [doorX, 0.001, front + 0.011]);
  clay.put(
    box(0.046, 0.016, 0.002),
    { color: '#ffd08a', glow: 'lantern' },
    [doorX, doorH + 0.014, front + 0.0012],
    [0, 0, 0],
    [0.22, 0.35, 1],
  );

  const wy = h * 0.52;
  if (look.shop) {
    windowAt(clay, [-w * 0.18, wy * 0.92, front], 0, w * 0.42, h * 0.46);
    const awning = 6;
    for (let i = 0; i < awning; i++) {
      clay.put(
        box((w * 0.52) / awning, 0.003, 0.026),
        { color: i % 2 ? '#f2ece0' : '#b8121c' },
        [-w * 0.18 + ((i + 0.5) / awning - 0.5) * w * 0.52, h * 0.84, front + 0.013],
        [0.5, 0, 0],
      );
    }
  } else {
    for (const s of [1, -1]) {
      windowAt(clay, [s * w * 0.32, wy, front], 0, 0.02, 0.027);
      if (look.shutters) {
        for (const e of [1, -1])
          clay.put(box(0.009, 0.031, 0.004), { color: look.shutters }, [
            s * w * 0.32 + e * 0.0185,
            wy,
            front + 0.003,
          ]);
      }
    }
  }
  windowAt(clay, [0, h + peak * 0.38, front], 0, 0.02, 0.024);
  windowAt(clay, [0, h + peak * 0.34, -front], Math.PI, 0.02, 0.024);
  for (const s of [1, -1]) {
    for (const t of [-0.24, 0.24])
      windowAt(clay, [(s * w) / 2, wy, t * d], (s * Math.PI) / 2, 0.02, 0.027);
    windowAt(clay, [s * w * 0.25, wy, -front], Math.PI, 0.022, 0.028);
  }
  if (look.timber) {
    const beam: Finish = { color: '#3b2416' };
    const thick = 0.0055;
    for (const s of [1, -1]) {
      const z = s * (front + 0.001);
      clay.put(box(w, thick, 0.004), beam, [0, h - 0.002, z]);
      clay.put(box(w, thick, 0.004), beam, [0, h * 0.2, z]);
      for (const x of [-0.49, -0.16, 0.16, 0.49])
        clay.put(box(thick, h, 0.004), beam, [x * w, h / 2, z]);
      for (const x of [-1, 1])
        clay.put(
          box(thick, peak * 0.8, 0.004),
          beam,
          [x * w * 0.16, h + peak * 0.3, z],
          [0, 0, x * 0.5],
        );
    }
  }
  if (look.dormer) {
    for (const s of [1, -1]) {
      const x = s * w * 0.27;
      const y = h + peak * 0.42;
      clay.put(box(0.03, 0.032, 0.036, 2, 2, 2), wall, [x, y, 0]);
      windowAt(clay, [x + s * 0.015, y + 0.004, 0], (s * Math.PI) / 2, 0.018, 0.018);
      for (const e of [1, -1])
        clay.put(
          blanket(0.034, 0.028, 0.009, roll),
          SNOW,
          [x, y + 0.024, e * 0.0115],
          [e * 0.62, 0, 0],
        );
    }
  }
  return clay;
}

export function church(roll: Dice): Clay {
  const clay = new Clay();
  const wall: Finish = { color: '#d9cdb8' };
  const w = 0.12;
  const d = 0.17;
  const h = 0.1;
  const peak = 0.085;
  clay.put(box(w, h + 0.05, d, 7, 7, 9), wall, [0, h / 2 - 0.025, -0.03]);
  clay.put(gable(w, peak, d), wall, [0, h, -0.03]);
  const slope = Math.atan2(peak, w / 2);
  const side = Math.hypot(peak, w / 2) + 0.016;
  for (const s of [1, -1]) {
    clay.put(
      box(side, 0.008, d + 0.02, 6, 1, 8),
      { color: '#3c4a5c' },
      [s * (w / 4 + 0.004), h + peak / 2, -0.03],
      [0, 0, -s * slope],
    );
    clay.put(
      blanket(side * 0.98, d + 0.02, 0.013, roll),
      SNOW,
      [s * (w / 4 + 0.011), h + peak / 2 + 0.0055, -0.03],
      [0, s < 0 ? Math.PI : 0, -slope],
    );
    for (const t of [-0.3, 0.02, 0.34]) {
      const z = -0.03 + t * d;
      windowAt(clay, [(s * w) / 2, h * 0.5, z], (s * Math.PI) / 2, 0.018, 0.04);
      clay.put(
        new CylinderGeometry(0.009, 0.009, 0.002, 14, 1, false, 0, Math.PI)
          .rotateX(Math.PI / 2)
          .rotateZ(Math.PI / 2),
        { color: '#ff9f5a', glow: 'window' },
        [(s * w) / 2 + s * 0.0012, h * 0.5 + 0.02, z],
        [0, (s * Math.PI) / 2, 0],
      );
    }
  }
  const tower = 0.062;
  const high = 0.225;
  const z = 0.065;
  clay.put(box(tower, high + 0.05, tower, 4, 12, 4), wall, [0, high / 2 - 0.025, z]);
  for (const y of [h + 0.01, high])
    clay.put(box(tower + 0.012, 0.009, tower + 0.012, 4, 1, 4), WHITE, [0, y, z]);
  clay.put(
    new ConeGeometry(tower * 0.78, 0.15, 4, 6).rotateY(Math.PI / 4),
    { color: '#3c4a5c', gloss: 0.4 },
    [0, high + 0.078, z],
  );
  clay.put(
    new ConeGeometry(tower * 0.8, 0.05, 4, 4, true).rotateY(Math.PI / 4),
    SNOW,
    [0, high + 0.031, z],
    [0, 0, 0],
    [1.02, 1, 1.02],
  );
  clay.put(new SphereGeometry(0.007, 10, 8), { color: '#e8b04a', gloss: 1 }, [0, high + 0.157, z]);
  clay.put(box(0.004, 0.032, 0.004), { color: '#e8b04a', gloss: 1 }, [0, high + 0.176, z]);
  clay.put(box(0.018, 0.004, 0.004), { color: '#e8b04a', gloss: 1 }, [0, high + 0.181, z]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const out = tower / 2;
    windowAt(clay, [Math.sin(a) * out, high * 0.83, z + Math.cos(a) * out], a, 0.02, 0.032);
  }
  clay.put(
    new CylinderGeometry(0.015, 0.015, 0.003, 24).rotateX(Math.PI / 2),
    { color: '#ffb454', glow: 'window' },
    [0, high * 0.58, z + tower / 2 + 0.001],
  );
  clay.put(new TorusGeometry(0.0155, 0.0025, 8, 28), WHITE, [
    0,
    high * 0.58,
    z + tower / 2 + 0.002,
  ]);
  clay.put(box(0.03, 0.052, 0.004, 2, 3, 1), { color: '#6b2418', gloss: 0.6 }, [
    0,
    0.026,
    z + tower / 2 + 0.002,
  ]);
  clay.put(box(0.05, 0.007, 0.024, 3, 1, 2), { color: '#8b8178' }, [
    0,
    0.001,
    z + tower / 2 + 0.012,
  ]);
  return clay;
}

export function lamppost(): Clay {
  const clay = new Clay();
  const iron: Finish = { color: '#1c2420', gloss: 0.7 };
  clay.add(
    lathe(
      [
        [0.006, 0],
        [0.006, 0.006],
        [0.0032, 0.012],
        [0.0024, 0.02],
        [0.0022, 0.085],
        [0.004, 0.088],
        [0.0015, 0.092],
      ],
      10,
    ),
    iron,
  );
  clay.put(
    new CylinderGeometry(0.006, 0.0042, 0.014, 6),
    { color: '#ffc98a', glow: 'lantern' },
    [0, 0.0995, 0],
  );
  clay.put(new ConeGeometry(0.0085, 0.008, 6), iron, [0, 0.1105, 0]);
  clay.put(new SphereGeometry(0.0072, 10, 6), SNOW, [0, 0.1135, 0], [0, 0, 0], [1, 0.5, 1]);
  clay.put(new TorusGeometry(0.0055, 0.0022, 6, 14), { color: '#1d5c2e' }, [0, 0.074, 0.0015]);
  clay.put(new SphereGeometry(0.0026, 8, 6), { color: '#c30f1a', gloss: 0.8 }, [0, 0.069, 0.0035]);
  return clay;
}

export function candyGate(): Clay {
  const clay = new Clay();
  const red = new Color('#c20d18');
  const white = new Color('#f7f2ea');
  const cane = (s: number) =>
    tube(
      [
        v(s * 0.052, -0.01, 0),
        v(s * 0.052, 0.05, 0),
        v(s * 0.051, 0.085, 0),
        v(s * 0.038, 0.112, 0),
        v(s * 0.018, 0.118, 0),
        v(s * 0.004, 0.104, 0),
      ],
      0.0065,
      90,
      12,
    );
  for (const s of [1, -1]) {
    clay.add(cane(s), {
      color: (p: Vector3) =>
        Math.sin((p.y * 190 + p.x * 120) * 1 + Math.atan2(p.z, p.x - s * 0.052)) > 0 ? red : white,
      gloss: 1,
    });
  }
  clay.put(new SphereGeometry(0.009, 12, 8), { color: '#c20d18', gloss: 0.9 }, [0, 0.104, 0.004]);
  return clay;
}
