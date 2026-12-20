// What lies on the table and hangs from the tree.
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Material,
  Matrix4,
  Object3D,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  along,
  band,
  copies,
  dice,
  group,
  lathe,
  merge,
  moved,
  paint,
  place,
  solid,
  Triple,
  tube,
  v,
} from './kit';
import { Circuit, lamp, PAINT } from './paint';

/** A pine branch: a stem and its needles. `needles` sets how close it can be seen. */
export function sprigGeometry(
  seed: number,
  length: number,
  needles: number,
  needle = 0.24,
  thick = 0.0085,
): BufferGeometry {
  const roll = dice(seed);
  const bend = roll.between(-0.16, 0.16) * length;
  const stem = (t: number) =>
    v(Math.sin(t * 2.2) * bend, t * length, Math.sin(t * 1.7 + 1) * bend * 0.5);
  const parts = [tube([0, 0.33, 0.66, 1].map(stem), 0.016 * Math.sqrt(length), 12, 5)];
  const blade = new CylinderGeometry(0.12, 1, 1, 3, 1, true).translate(0, 0.5, 0);
  for (let i = 0; i < needles; i++) {
    const t = Math.pow(roll(), 0.9) * 0.99;
    const at = stem(t);
    const forward = stem(Math.min(1, t + 0.02))
      .sub(stem(Math.max(0, t - 0.02)))
      .normalize();
    const angle = roll() * Math.PI * 2;
    // Fir needles comb to the sides more than up and down.
    const side = v(Math.cos(angle), 0, Math.sin(angle) * 0.62);
    const lean = roll.between(0.75, 1.15) * (t > 0.95 ? 2.4 : 1);
    const size = needle * roll.between(0.75, 1.1) * (1 - 0.35 * t);
    parts.push(
      blade
        .clone()
        .applyMatrix4(
          along(at, side.addScaledVector(forward, lean), [thick, size, thick], roll() * 3),
        ),
    );
  }
  return merge(parts);
}

export function ornament(paintwork: Material, radius: number, detail = 72): Group {
  const cap = merge([
    new CylinderGeometry(radius * 0.2, radius * 0.22, radius * 0.2, 28, 1).translate(
      0,
      radius * 1.05,
      0,
    ),
    new TorusGeometry(radius * 0.205, radius * 0.022, 8, 28)
      .rotateX(Math.PI / 2)
      .translate(0, radius * 0.97, 0),
    new TorusGeometry(radius * 0.1, radius * 0.016, 8, 24).translate(0, radius * 1.23, 0),
  ]);
  return group(
    solid(new SphereGeometry(radius, detail, detail / 2), paintwork),
    solid(cap, PAINT.gold),
  );
}

export function bell(size: number): Group {
  const skin = lathe(
    [
      [0.02, 1],
      [0.2, 0.99],
      [0.33, 0.93],
      [0.41, 0.82],
      [0.45, 0.66],
      [0.49, 0.46],
      [0.56, 0.27],
      [0.68, 0.11],
      [0.8, 0.02],
      [0.82, -0.02],
      [0.79, -0.03],
      [0.72, 0.02],
      [0.6, 0.14],
      [0.5, 0.3],
      [0.43, 0.5],
      [0.39, 0.66],
      [0.33, 0.82],
      [0.02, 0.9],
    ].reverse() as [number, number][],
  );
  const ring = new TorusGeometry(0.12, 0.028, 12, 32).translate(0, 1.1, 0);
  const clapper = new SphereGeometry(0.16, 24, 16).translate(0, 0.04, 0);
  return group(place(solid(merge([skin, ring, clapper]), PAINT.gold), [0, 0, 0], [0, 0, 0], size));
}

export function pineconeGeometry(seed: number): BufferGeometry {
  const roll = dice(seed);
  const brown = new Color('#4a2712');
  const tip = new Color('#b08a62');
  const scale = new SphereGeometry(1, 12, 8);
  paint(scale, (at) => brown.clone().lerp(tip, Math.max(0, Math.min(1, at.y * 1.6 - 0.65))));
  const parts: BufferGeometry[] = [
    paint(new SphereGeometry(0.2, 12, 10).scale(1, 2.1, 1).translate(0, 0.5, 0), '#2a160b'),
  ];
  const count = 120;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const angle = i * 2.39996;
    const open = Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) ** 0.7;
    const out = v(Math.cos(angle), 0, Math.sin(angle));
    const at = out
      .clone()
      .multiplyScalar(0.1 + 0.16 * open)
      .add(v(0, 0.08 + t * 0.95, 0));
    const direction = out
      .multiplyScalar(1 - t * 0.55)
      .add(v(0, -0.25 + t * 1.5 + roll.between(-0.06, 0.06), 0));
    const size = 0.1 + 0.16 * open;
    parts.push(
      scale
        .clone()
        .scale(size * 0.72, size, size * 0.2)
        .translate(0, size * 0.8, 0)
        .applyMatrix4(along(at, direction, [1, 1, 1], 0)),
    );
  }
  return merge(parts);
}

/** Aligns the flat side of a bow or a band with the table. */
const up = v(0, 1, 0);

export function bow(size: number, cloth: Material): Group {
  const parts: BufferGeometry[] = [];
  const loops = 6;
  for (let i = 0; i < loops; i++) {
    const angle = (i / loops) * Math.PI * 2 + 0.3;
    const out = v(Math.cos(angle), 0, Math.sin(angle));
    const high = i % 2 ? 0.75 : 0.45;
    const point = (r: number, y: number) =>
      out
        .clone()
        .multiplyScalar(r * size)
        .add(v(0, y * size, 0));
    const side = v(-out.z, 0, out.x);
    parts.push(
      band(
        [
          point(0.02, 0.06),
          point(0.5, high * 0.95),
          point(0.95, high),
          point(1.02, high * 0.5),
          point(0.6, 0.12),
          point(0.03, 0.03),
        ],
        size * 0.42,
        () => side,
        40,
      ),
    );
  }
  for (const [x, z] of [
    [1, 0.5],
    [-0.8, 0.75],
  ]) {
    const out = v(x, 0, z).normalize();
    const side = v(-out.z, 0, out.x);
    const point = (r: number, y: number) =>
      out
        .clone()
        .multiplyScalar(r * size)
        .add(v(0, y * size, 0));
    parts.push(
      band(
        [point(0, 0.05), point(0.6, 0.16), point(1.1, 0.03), point(1.6, 0.1)],
        size * 0.38,
        () => side,
        30,
      ),
    );
  }
  parts.push(
    new SphereGeometry(size * 0.17, 20, 14).scale(1, 0.75, 1).translate(0, size * 0.12, 0),
  );
  return group(solid(merge(parts), cloth));
}

export function gift(size: Triple, paper: Material, cloth: Material): Group {
  const [w, h, d] = size;
  const wide = Math.min(w, d) * 0.14;
  const lift = 0.006;
  const strap = merge([
    new BoxGeometry(wide, h + lift * 2, d + lift * 2),
    new BoxGeometry(w + lift * 2, h + lift * 2, wide),
  ]).translate(0, h / 2, 0);
  const box = new RoundedBoxGeometry(w, h, d, 3, 0.025).translate(0, h / 2, 0);
  return group(
    solid(box, paper),
    solid(strap, cloth),
    place(bow(Math.min(w, d) * 0.34, cloth), [0, h + lift, 0]),
  );
}

export function cinnamonGeometry(length: number): BufferGeometry {
  const shape = new Shape();
  const turns = (from: number, to: number, inner: number) => {
    const points: [number, number][] = [];
    for (let i = 0; i <= 40; i++) {
      const t = from + ((to - from) * i) / 40;
      const r = inner + Math.abs(t) * 0.0065;
      points.push([Math.cos(t) * r, Math.sin(t) * r]);
    }
    return points;
  };
  const outer = turns(0, 9.2, 0.032);
  const back = turns(9.2, 0, 0.02);
  shape.moveTo(...outer[0]);
  [...outer.slice(1), ...back].forEach(([x, y]) => shape.lineTo(x, y));
  return new ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    curveSegments: 1,
  }).translate(0, 0, -length / 2);
}

export function cinnamonBundle(): Group {
  const sticks = [
    [0, 0.09],
    [0.17, 0.09],
    [0.085, 0.235],
    [-0.17, 0.09],
  ].map(([x, y], i) => moved(cinnamonGeometry(1.15 + i * 0.06), [x, y, 0], [0, 0, i * 1.3]));
  const ties = [-0.03, 0, 0.03].map((z) =>
    new TorusGeometry(0.21, 0.014, 8, 40).scale(1.22, 0.8, 1).translate(-0.01, 0.145, z),
  );
  return group(solid(merge(sticks), PAINT.cinnamon), solid(merge(ties), PAINT.twine));
}

export function starShape(points: number, outer: number, inner: number, round = 0.35): Shape {
  const corner = (i: number) => {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  };
  const shape = new Shape();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const [px, py] = corner(i - 1 + total);
    const [x, y] = corner(i);
    const [nx, ny] = corner(i + 1);
    const soft = i % 2 ? 0.1 : round;
    const enter = [x + (px - x) * soft, y + (py - y) * soft] as const;
    const leave = [x + (nx - x) * soft, y + (ny - y) * soft] as const;
    if (i) shape.lineTo(...enter);
    else shape.moveTo(...enter);
    shape.quadraticCurveTo(x, y, ...leave);
  }
  shape.closePath();
  return shape;
}

export function cookie(size: number): Group {
  const dough = new ExtrudeGeometry(starShape(5, 0.5, 0.29), {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.03,
    bevelSegments: 4,
    curveSegments: 8,
  });
  const line = starShape(5, 0.43, 0.235)
    .getSpacedPoints(90)
    .map((p) => v(p.x, p.y, 0.105));
  const dots = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    return new SphereGeometry(0.028, 12, 8).translate(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.105);
  });
  const icing = merge([
    tube(line, 0.015, 180, 8, true),
    ...dots,
    new SphereGeometry(0.035, 12, 8).translate(0, 0, 0.105),
  ]);
  return group(
    place(
      group(solid(dough, PAINT.ginger), solid(icing, PAINT.icing)),
      [0, 0, 0],
      [-Math.PI / 2, 0, 0],
      size,
    ),
  );
}

export function flame(circuit: Circuit, size: number, power: number): Group {
  const body = lathe(
    [
      [0.001, 0],
      [0.11, 0.07],
      [0.165, 0.2],
      [0.15, 0.36],
      [0.095, 0.56],
      [0.04, 0.76],
      [0.001, 0.95],
    ],
    24,
  );
  return group(place(solid(body, lamp(circuit, '#ff9a3c', power)), [0, 0, 0], [0, 0, 0], size));
}

export function candle(radius: number, height: number, wax: Material): Group {
  const body = lathe([
    [0.001, 0],
    [radius, 0],
    [radius, height * 0.96],
    [radius * 0.97, height],
    [radius * 0.88, height * 1.005],
    [radius * 0.78, height - radius * 0.1],
    [radius * 0.5, height - radius * 0.22],
    [0.001, height - radius * 0.26],
  ]);
  const pool = height - radius * 0.26;
  const wick = new CylinderGeometry(0.012, 0.014, 0.12, 8).translate(0, pool + 0.05, 0);
  const dish = lathe([
    [0.001, 0.0],
    [radius * 1.5, 0.0],
    [radius * 1.62, 0.05],
    [radius * 1.55, 0.06],
    [radius * 1.3, 0.025],
    [0.001, 0.025],
  ]);
  return group(
    place(solid(body, wax), [0, 0.025, 0]),
    place(solid(wick, PAINT.wick), [0, 0.025, 0]),
    solid(dish, PAINT.brass),
    place(flame('candles', 0.34, 45), [0, pool + 0.1, 0]),
  );
}

export function candyCane(height: number): BufferGeometry {
  const path: Vector3[] = [];
  for (let i = 0; i <= 10; i++) path.push(v(0, (i / 10) * 0.72, 0));
  for (let i = 1; i <= 12; i++) {
    const a = Math.PI - (i / 12) * Math.PI * 1.08;
    path.push(v(0.17 + Math.cos(a) * 0.17, 0.72 + Math.sin(a) * 0.17, 0));
  }
  const sides = 24;
  const steps = 220;
  const cane = tube(path, 0.045, steps, sides);
  const red = new Color('#b3060f');
  const white = new Color('#f5efe6');
  paint(cane, (_, i) => {
    const ring = Math.floor(i / (sides + 1));
    const side = (i % (sides + 1)) / sides;
    const turn = ((((ring / steps) * 11 + side) % 1) + 1) % 1;
    return turn < 0.42 ? red : white;
  });
  return cane.scale(height, height, height);
}

export function mug(): Group {
  const cup = lathe([
    [0.001, 0],
    [0.34, 0],
    [0.38, 0.03],
    [0.4, 0.12],
    [0.41, 0.8],
    [0.425, 0.86],
    [0.41, 0.885],
    [0.385, 0.86],
    [0.37, 0.8],
    [0.36, 0.1],
    [0.001, 0.08],
  ]);
  const handle = tube(
    [v(0.38, 0.7, 0), v(0.58, 0.72, 0), v(0.68, 0.52, 0), v(0.62, 0.28, 0), v(0.39, 0.2, 0)],
    0.045,
    40,
    14,
  );
  const roll = dice(5);
  const sweets: Matrix4[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = 0.09 * Math.sqrt(i);
    sweets.push(
      along(
        v(Math.cos(a) * r, 0.8 + roll() * 0.03, Math.sin(a) * r),
        v(roll() - 0.5, 1, roll() - 0.5),
        [1, 1, 1],
      ),
    );
  }
  return group(
    solid(merge([cup, handle]), PAINT.redGlass),
    solid(new CylinderGeometry(0.375, 0.375, 0.01, 48).translate(0, 0.78, 0), PAINT.leather),
    copies(new RoundedBoxGeometry(0.14, 0.12, 0.14, 4, 0.045), PAINT.fluff, sweets),
    place(solid(candyCane(1.15), PAINT.candy), [0.2, 0.3, -0.1], [0.1, 0.6, -0.22]),
  );
}

/** A string of small lamps that sags between two points. */
export function lights(
  circuit: Circuit,
  from: Vector3,
  to: Vector3,
  sag: number,
  count: number,
  tints: readonly string[],
  size: number,
  power: number,
): Object3D {
  const at = (t: number) =>
    from
      .clone()
      .lerp(to, t)
      .add(up.clone().multiplyScalar(-sag * 4 * t * (1 - t)));
  const bulbs = new Map<string, Matrix4[]>();
  for (let i = 0; i < count; i++) {
    const tint = tints[i % tints.length];
    bulbs.set(tint, [
      ...(bulbs.get(tint) ?? []),
      along(at((i + 0.5) / count), up, [size, size * 1.3, size]),
    ]);
  }
  const bead = new SphereGeometry(1, 8, 6);
  return group(
    solid(
      tube(
        Array.from({ length: 12 }, (_, i) => at(i / 11)),
        size * 0.16,
        40,
        4,
      ),
      PAINT.wick,
    ),
    ...[...bulbs].map(([tint, places]) => copies(bead, lamp(circuit, tint, power), places)),
  );
}
