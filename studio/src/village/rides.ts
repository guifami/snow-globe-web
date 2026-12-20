// What moves: the train, the big wheel, the sleigh, the balloons and the skaters.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import { lathe, tube, v } from '../kit';
import { Clay, Finish, Glow } from './clay';
import { parcel } from './nature';

const GOLD: Finish = { color: '#e8b04a', gloss: 1 };
const BLACK: Finish = { color: '#161a1a', gloss: 0.8 };
const RED: Finish = { color: '#b90f19', gloss: 0.9 };
const GREEN: Finish = { color: '#12542f', gloss: 0.9 };
const SNOW: Finish = { color: '#f3f7fd', gloss: 0.3 };

const box = (w: number, h: number, d: number, s = 2) => new BoxGeometry(w, h, d, s, s, s);
const wheel = (r: number, w = 0.003) => new CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2);

function wheels(clay: Clay, at: readonly number[], r: number, x = 0.0125): void {
  for (const z of at) {
    for (const s of [1, -1]) {
      clay.put(wheel(r), BLACK, [s * x, r, z]);
      clay.put(new TorusGeometry(r * 0.72, r * 0.12, 6, 16).rotateY(Math.PI / 2), RED, [
        s * (x + 0.0015),
        r,
        z,
      ]);
    }
  }
}

/** Every car looks to +Z. */
export function engine(): Clay {
  const clay = new Clay();
  wheels(clay, [-0.022, -0.004, 0.014], 0.0088);
  clay.put(box(0.026, 0.006, 0.074), BLACK, [0, 0.0105, 0]);
  clay.put(
    new CylinderGeometry(0.0122, 0.0122, 0.046, 22, 4).rotateX(Math.PI / 2),
    RED,
    [0, 0.026, 0.012],
  );
  for (const z of [-0.004, 0.012, 0.028])
    clay.put(new TorusGeometry(0.0123, 0.0011, 6, 24), GOLD, [0, 0.026, z]);
  clay.put(
    new CylinderGeometry(0.0108, 0.0122, 0.004, 22).rotateX(Math.PI / 2),
    BLACK,
    [0, 0.026, 0.037],
  );
  clay.put(
    new SphereGeometry(0.0038, 10, 8),
    { color: '#ffe0a8', glow: 'lantern' },
    [0, 0.0405, 0.034],
  );
  clay.add(
    lathe(
      [
        [0.0035, 0],
        [0.0035, 0.012],
        [0.0072, 0.019],
        [0.0072, 0.022],
        [0.004, 0.022],
        [0.001, 0.014],
      ],
      16,
    ).translate(0, 0.036, 0.024),
    BLACK,
  );
  clay.put(new SphereGeometry(0.0056, 14, 10), GOLD, [0, 0.038, 0.007]);
  clay.put(box(0.027, 0.03, 0.022), GREEN, [0, 0.029, -0.022]);
  clay.put(box(0.0275, 0.012, 0.011), { color: '#ffb454', glow: 'window' }, [0, 0.035, -0.022]);
  clay.put(box(0.033, 0.003, 0.029), BLACK, [0, 0.0455, -0.022]);
  clay.put(
    new SphereGeometry(1, 12, 8),
    SNOW,
    [0, 0.047, -0.022],
    [0, 0, 0],
    [0.0155, 0.003, 0.0135],
  );
  clay.put(
    new CylinderGeometry(0.001, 0.017, 0.013, 3, 1).rotateX(0.5),
    RED,
    [0, 0.0075, 0.043],
    [0, Math.PI, 0],
    [0.9, 1, 0.7],
  );
  return clay;
}

export function wagon(load: 'gifts' | 'people' | 'tree'): Clay {
  const clay = new Clay();
  wheels(clay, [-0.017, 0.017], 0.0062);
  const paint = load === 'people' ? GREEN : RED;
  clay.put(box(0.025, 0.004, 0.056), BLACK, [0, 0.0105, 0]);
  if (load === 'people') {
    clay.put(box(0.026, 0.026, 0.052, 3), paint, [0, 0.0255, 0]);
    for (const z of [-0.016, 0, 0.016])
      clay.put(box(0.0266, 0.0125, 0.011), { color: '#ffb454', glow: 'window' }, [0, 0.029, z]);
    clay.put(box(0.0268, 0.0022, 0.0525), GOLD, [0, 0.0195, 0]);
    clay.put(box(0.031, 0.003, 0.058), BLACK, [0, 0.04, 0]);
    clay.put(
      new SphereGeometry(1, 14, 8),
      SNOW,
      [0, 0.0415, 0],
      [0, 0, 0],
      [0.0145, 0.0034, 0.027],
    );
  } else {
    for (const s of [1, -1]) {
      clay.put(box(0.0022, 0.014, 0.052), paint, [s * 0.012, 0.0195, 0]);
      clay.put(box(0.026, 0.014, 0.0022), paint, [0, 0.0195, s * 0.025]);
      clay.put(box(0.0026, 0.002, 0.053), GOLD, [s * 0.0122, 0.027, 0]);
    }
    const tints = [
      ['#c20d18', '#f0bd57'],
      ['#f1e9dc', '#c20d18'],
      ['#12542f', '#f0bd57'],
      ['#2d5fa8', '#f1e9dc'],
    ];
    const spots = [
      [-0.004, 0.013, -0.015],
      [0.005, 0.014, 0.001],
      [-0.004, 0.013, 0.016],
      [0.004, 0.026, -0.008],
      [-0.002, 0.026, 0.009],
    ];
    spots.forEach(([x, y, z], i) =>
      clay.join(parcel(0.0145, tints[i % 4][0], tints[i % 4][1]), parcelAt(x, y, z, i)),
    );
  }
  return clay;
}

const rotated = (turn: number) => new Matrix4().makeRotationY(turn);
const parcelAt = (x: number, y: number, z: number, i: number) =>
  rotated(i * 0.7).setPosition(x, y, z);

export function rails(radius: number, ground: number): Clay {
  const clay = new Clay();
  for (const r of [radius - 0.0105, radius + 0.0105])
    clay.put(
      new TorusGeometry(r, 0.0014, 6, 220).rotateX(Math.PI / 2),
      { color: '#8d8a88', gloss: 1 },
      [0, ground + 0.005, 0],
    );
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    clay.put(
      new BoxGeometry(0.034, 0.003, 0.0072),
      { color: '#4a2f1d' },
      [Math.cos(a) * radius, ground + 0.002, Math.sin(a) * radius],
      [0, -a, 0],
    );
  }
  return clay;
}

/** Turns around Z, at the origin. */
export function bigWheel(radius: number): Clay {
  const clay = new Clay();
  const white: Finish = { color: '#e9e2d4', gloss: 0.7 };
  const arms = 12;
  for (const z of [-0.014, 0.014]) {
    clay.put(new TorusGeometry(radius, 0.0024, 6, 72), white, [0, 0, z]);
    clay.put(new TorusGeometry(radius * 0.62, 0.0014, 5, 60), white, [0, 0, z]);
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2;
      clay.put(
        new CylinderGeometry(0.0013, 0.0013, radius, 5),
        white,
        [(Math.cos(a) * radius) / 2, (Math.sin(a) * radius) / 2, z],
        [0, 0, a - Math.PI / 2],
      );
      for (let k = 1; k <= 5; k++) {
        const glow: Glow = (i + k) % 2 ? 'partyA' : 'partyB';
        const r = (radius * k) / 5;
        clay.put(
          new SphereGeometry(0.0031, 6, 5),
          { color: ['#ffc445', '#ff2b22', '#4a8cff', '#35e36a'][i % 4], glow },
          [Math.cos(a) * r, Math.sin(a) * r, z + Math.sign(z) * 0.003],
        );
      }
      const b = a + Math.PI / arms;
      clay.put(
        new SphereGeometry(0.0031, 6, 5),
        { color: '#ffc445', glow: i % 2 ? 'partyB' : 'partyA' },
        [Math.cos(b) * radius, Math.sin(b) * radius, z + Math.sign(z) * 0.003],
      );
    }
  }
  clay.put(new CylinderGeometry(0.008, 0.008, 0.05, 16).rotateX(Math.PI / 2), GOLD, [0, 0, 0]);
  return clay;
}

export function cabin(color: string): Clay {
  const clay = new Clay();
  clay.add(
    lathe(
      [
        [0.001, -0.03],
        [0.009, -0.029],
        [0.0125, -0.022],
        [0.0125, -0.014],
        [0.0115, -0.013],
        [0.0115, -0.02],
        [0.001, -0.025],
      ],
      16,
    ),
    { color, gloss: 0.9 },
  );
  clay.add(
    lathe(
      [
        [0.0145, -0.005],
        [0.006, 0.001],
        [0.001, 0.0025],
      ],
      16,
    ),
    { color, gloss: 0.9 },
  );
  for (const s of [1, -1])
    clay.put(new CylinderGeometry(0.0007, 0.0007, 0.014, 4), GOLD, [s * 0.011, -0.009, 0]);
  return clay;
}

export function wheelStand(height: number): Clay {
  const clay = new Clay();
  const white: Finish = { color: '#b90f19', gloss: 0.8 };
  for (const z of [-0.026, 0.026]) {
    for (const s of [1, -1])
      clay.add(
        tube(
          [v(s * 0.075, -0.02, z * 1.35), v(s * 0.037, height * 0.5, z * 1.15), v(0, height, z)],
          0.0035,
          12,
          7,
        ),
        white,
      );
  }
  clay.put(new BoxGeometry(0.17, 0.01, 0.09, 8, 1, 5), { color: '#8b8178' }, [0, -0.001, 0]);
  return clay;
}

function antlers(clay: Clay, y: number, z: number): void {
  for (const s of [1, -1]) {
    clay.add(
      tube(
        [v(s * 0.0018, y, z), v(s * 0.006, y + 0.007, z - 0.002), v(s * 0.0062, y + 0.014, z)],
        0.0008,
        8,
        4,
      ),
      { color: '#b98a55' },
    );
    clay.add(
      tube(
        [v(s * 0.0055, y + 0.006, z - 0.002), v(s * 0.009, y + 0.0095, z + 0.002)],
        0.0007,
        5,
        4,
      ),
      { color: '#b98a55' },
    );
  }
}

/** Flies to +Z. */
export function deer(first: boolean): Clay {
  const clay = new Clay();
  const coat: Finish = { color: '#8a5429' };
  const body = new SphereGeometry(1, 18, 12);
  clay.put(body, coat, [0, 0.02, 0], [0.08, 0, 0], [0.0072, 0.0082, 0.018]);
  clay.put(body, { color: '#e2c79c' }, [0, 0.017, 0.013], [0.3, 0, 0], [0.0052, 0.0062, 0.0055]);
  clay.add(
    tube([v(0, 0.023, 0.013), v(0, 0.032, 0.019), v(0, 0.0385, 0.021)], 0.0036, 10, 9),
    coat,
  );
  clay.put(body, coat, [0, 0.0405, 0.0245], [0.35, 0, 0], [0.0039, 0.0041, 0.0072]);
  clay.put(
    body,
    first ? { color: '#ff2418', glow: 'partyA' } : { color: '#1a120c', gloss: 1 },
    [0, 0.039, 0.0318],
    [0, 0, 0],
    first ? 0.0024 : 0.0016,
  );
  for (const s of [1, -1]) {
    clay.add(
      tube(
        [v(s * 0.004, 0.015, 0.012), v(s * 0.0045, 0.009, 0.0185), v(s * 0.0045, 0.005, 0.0125)],
        0.0015,
        8,
        6,
      ),
      coat,
    );
    clay.add(
      tube(
        [v(s * 0.004, 0.015, -0.013), v(s * 0.0045, 0.008, -0.0165), v(s * 0.0045, 0.003, -0.0245)],
        0.0015,
        8,
        6,
      ),
      coat,
    );
    clay.put(body, coat, [s * 0.0045, 0.0435, 0.0205], [0, 0, s * -0.9], [0.0012, 0.0034, 0.002]);
  }
  clay.put(body, { color: '#f1e9dc' }, [0, 0.0245, -0.0185], [0, 0, 0], 0.0028);
  clay.put(new TorusGeometry(0.0078, 0.0011, 6, 18), RED, [0, 0.0205, 0.006]);
  antlers(clay, 0.0435, 0.022);
  return clay;
}

export function sleigh(): Clay {
  const clay = new Clay();
  const side = (s: number) => {
    const line = [
      v(s * 0.0135, 0.0015, 0.033),
      v(s * 0.0135, -0.0005, 0.022),
      v(s * 0.0135, -0.0005, -0.022),
      v(s * 0.0135, 0.0005, -0.028),
    ];
    return tube([v(s * 0.0135, 0.0095, 0.0355), ...line], 0.0012, 40, 6);
  };
  const hull = lathe(
    [
      [0.001, -0.5],
      [0.42, -0.42],
      [0.56, -0.1],
      [0.6, 0.32],
      [0.54, 0.32],
      [0.5, -0.06],
      [0.001, -0.3],
    ],
    28,
  );
  clay.put(hull, RED, [0, 0.0165, 0], [0, 0, 0], [0.026, 0.026, 0.049]);
  clay.put(
    new TorusGeometry(0.58, 0.035, 6, 40).rotateX(Math.PI / 2),
    GOLD,
    [0, 0.0252, 0],
    [0, 0, 0],
    [0.026, 0.04, 0.049],
  );
  for (const s of [1, -1]) {
    clay.add(side(s), GOLD);
    for (const z of [-0.013, 0.013])
      clay.put(new CylinderGeometry(0.001, 0.001, 0.009, 5), GOLD, [s * 0.0125, 0.004, z]);
  }
  // Santa
  const round = new SphereGeometry(1, 18, 14);
  clay.put(round, { color: '#c20d18' }, [0, 0.0285, 0.004], [0, 0, 0], [0.0095, 0.0115, 0.0088]);
  clay.put(round, { color: '#f1c6a2' }, [0, 0.0435, 0.005], [0, 0, 0], 0.0056);
  clay.put(round, { color: '#f7f4ee' }, [0, 0.04, 0.0078], [0.3, 0, 0], [0.0056, 0.0058, 0.0038]);
  clay.put(
    new TorusGeometry(0.0052, 0.0016, 7, 18).rotateX(Math.PI / 2),
    { color: '#f7f4ee' },
    [0, 0.0468, 0.0045],
  );
  clay.add(
    tube(
      [
        v(0, 0.0465, 0.0045),
        v(0, 0.0535, 0.003),
        v(0.001, 0.0555, -0.002),
        v(0.002, 0.0525, -0.0065),
      ],
      0.0034,
      14,
      8,
    ),
    { color: '#c20d18' },
  );
  clay.put(round, { color: '#f7f4ee' }, [0.002, 0.0515, -0.0078], [0, 0, 0], 0.0023);
  clay.put(round, { color: '#7a4a24' }, [0, 0.034, -0.015], [0, 0, 0], [0.0115, 0.0135, 0.0105]);
  clay.join(parcel(0.009, '#12542f', '#f0bd57'), rotated(0.4).setPosition(0.004, 0.043, -0.014));
  clay.join(parcel(0.008, '#f1e9dc', '#c20d18'), rotated(1.1).setPosition(-0.005, 0.0425, -0.017));
  return clay;
}

export function balloon(first: string, second: string): Clay {
  const clay = new Clay();
  const a = new Color(first);
  const b = new Color(second);
  const skin: BufferGeometry = lathe(
    [
      [0.0085, 0.028],
      [0.018, 0.041],
      [0.031, 0.058],
      [0.038, 0.076],
      [0.0375, 0.092],
      [0.031, 0.106],
      [0.018, 0.1155],
      [0.001, 0.118],
    ],
    48,
  );
  clay.add(skin, {
    color: (p: Vector3) =>
      Math.floor(((Math.atan2(p.z, p.x) / (Math.PI * 2) + 1) * 12 + 0.01) % 2) ? a : b,
    gloss: 0.5,
  });
  clay.put(new TorusGeometry(0.0378, 0.0012, 6, 48).rotateX(Math.PI / 2), GOLD, [0, 0.08, 0]);
  clay.add(
    lathe(
      [
        [0.001, 0],
        [0.0075, 0],
        [0.0088, 0.011],
        [0.0078, 0.011],
        [0.0068, 0.002],
        [0.001, 0.002],
      ],
      16,
    ),
    { color: '#8a5a2c' },
  );
  clay.put(new TorusGeometry(0.0085, 0.0011, 6, 20).rotateX(Math.PI / 2), RED, [0, 0.011, 0]);
  clay.put(
    new SphereGeometry(0.0032, 8, 8),
    { color: '#ffab4d', glow: 'flame' },
    [0, 0.0265, 0],
    [0, 0, 0],
    [0.8, 1.6, 0.8],
  );
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * Math.PI * 2 + 0.4;
    clay.add(
      tube(
        [
          v(Math.cos(t) * 0.0083, 0.011, Math.sin(t) * 0.0083),
          v(Math.cos(t) * 0.009, 0.028, Math.sin(t) * 0.009),
        ],
        0.0004,
        4,
        4,
      ),
      { color: '#caa46a' },
    );
  }
  return clay;
}

/** A couple on the ice. */
export function skaters(): Clay {
  const clay = new Clay();
  const round = new SphereGeometry(1, 14, 10);
  [
    ['#c20d18', '#1f3d6d', 1],
    ['#12542f', '#6b2418', -1],
  ].forEach(([coat, trousers, s]) => {
    const x = (s as number) * 0.0115;
    for (const e of [1, -1]) {
      clay.add(
        tube([v(x + e * 0.0025, 0.013, 0), v(x + e * 0.003, 0.002, e * 0.004)], 0.0019, 6, 6),
        { color: trousers as string },
      );
      clay.put(new BoxGeometry(0.0014, 0.0016, 0.0085), GOLD, [x + e * 0.003, 0.0005, e * 0.004]);
    }
    clay.put(new CylinderGeometry(0.0038, 0.0062, 0.0165, 14, 3), { color: coat as string }, [
      x,
      0.02,
      0,
    ]);
    clay.put(round, { color: '#f1c6a2' }, [x, 0.0325, 0], [0, 0, 0], 0.0042);
    clay.put(
      round,
      { color: coat as string },
      [x, 0.0345, -0.0005],
      [0, 0, 0],
      [0.0046, 0.0032, 0.0046],
    );
    clay.put(round, SNOW, [x, 0.0385, 0], [0, 0, 0], 0.0017);
    clay.add(
      tube(
        [v(x, 0.0265, 0), v(x - (s as number) * 0.006, 0.0235, 0.0035), v(0, 0.0235, 0.004)],
        0.0016,
        8,
        6,
      ),
      { color: coat as string },
    );
  });
  return clay;
}
