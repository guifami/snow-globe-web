// The living room behind the table. The lens blurs it, but the glass of the globe reflects and bends it in focus.
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import {
  along,
  band,
  copies,
  dice,
  facing,
  group,
  lathe,
  matrix,
  merge,
  moved,
  place,
  solid,
  Triple,
  tube,
  v,
} from './kit';
import { Circuit, lamp, PAINT } from './paint';
import { bow, candle, flame, gift, lights, ornament, sprigGeometry, starShape } from './props';

const FLOOR = -7.2;
const CEILING = 17;
const BACK = -25;
const FRONT = 24;
const LEFT = -27;
const RIGHT = 21;

const WARM = ['#ffb056'] as const;
const PARTY = ['#ff2a2a', '#ffd24a', '#2bff5e', '#3f8cff', '#ff4fd0'] as const;

const box = (w: number, h: number, d: number, at: Triple, turn: Triple = [0, 0, 0]) =>
  moved(new BoxGeometry(w, h, d), at, turn);

export function room(): Group {
  return group(shell(), fireplace(), tree(), nightWindow(), seat(), garlands(), party(), softbox());
}

function shell(): Group {
  const w = RIGHT - LEFT;
  const d = FRONT - BACK;
  const h = CEILING - FLOOR;
  const x = (LEFT + RIGHT) / 2;
  const y = (CEILING + FLOOR) / 2;
  const z = (FRONT + BACK) / 2;
  const walls = merge([
    box(w, h, 0.4, [x, y, BACK - 0.2]),
    box(w, h, 0.4, [x, y, FRONT + 0.2]),
    box(0.4, h, d, [LEFT - 0.2, y, z]),
    box(0.4, h, d, [RIGHT + 0.2, y, z]),
    box(w, 0.4, d, [x, CEILING + 0.2, z]),
  ]);
  const frames: BufferGeometry[] = [
    box(w, 1.3, 0.5, [x, FLOOR + 0.65, BACK]),
    box(w, 0.7, 0.8, [x, CEILING - 0.35, BACK]),
  ];
  for (let i = 0; i < 9; i++) {
    const at = LEFT + 3 + i * 5.4;
    for (const [pw, ph, py] of [
      [4.2, 6.4, FLOOR + 5.2],
      [4.2, 11, FLOOR + 14.6],
    ]) {
      frames.push(
        box(pw, 0.22, 0.3, [at, py - ph / 2, BACK]),
        box(pw, 0.22, 0.3, [at, py + ph / 2, BACK]),
      );
      frames.push(
        box(0.22, ph, 0.3, [at - pw / 2, py, BACK]),
        box(0.22, ph, 0.3, [at + pw / 2, py, BACK]),
      );
    }
  }
  const beams = [-18, -9, 0, 9, 17].map((bx) => box(1, 1.1, d, [bx, CEILING - 0.55, z]));
  const boards: BufferGeometry[] = [];
  for (let i = 0; i < 26; i++)
    boards.push(box(w / 26 - 0.03, 0.3, d, [LEFT + (i + 0.5) * (w / 26), FLOOR - 0.15, z]));
  return group(
    solid(walls, PAINT.wall),
    solid(merge(frames), PAINT.trim),
    solid(merge(beams), PAINT.beam),
    solid(merge(boards), PAINT.floor),
    solid(box(17, 0.12, 12, [2, FLOOR + 0.06, -13]), PAINT.rug),
  );
}

function fireplace(): Group {
  const x = 7;
  const z = BACK + 1.6;
  const roll = dice(8);
  const bricks: Matrix4[] = [];
  for (let row = 0; row < 15; row++) {
    for (let i = 0; i < 9; i++)
      bricks.push(
        matrix(
          [x - 3.6 + i * 0.94 + (row % 2) * 0.4, FLOOR + 0.5 + row * 0.5, BACK + 0.5],
          [0, 0, roll.between(-0.02, 0.02)],
        ),
      );
  }
  const body = merge([
    box(2.1, 8.6, 3.2, [x - 5, FLOOR + 4.3, z]),
    box(2.1, 8.6, 3.2, [x + 5, FLOOR + 4.3, z]),
    box(12.1, 1.7, 3.2, [x, FLOOR + 8.2, z]),
    box(13.6, 0.55, 4.1, [x, FLOOR + 9.3, z + 0.2]),
    box(12.6, 0.3, 3.5, [x, FLOOR + 8.95, z + 0.1]),
    box(13.6, 0.5, 5.2, [x, FLOOR + 0.25, z + 0.8]),
    box(0.35, 5.6, 0.25, [x - 5.6, FLOOR + 4.4, z + 1.65]),
    box(0.35, 5.6, 0.25, [x - 4.4, FLOOR + 4.4, z + 1.65]),
    box(0.35, 5.6, 0.25, [x + 5.6, FLOOR + 4.4, z + 1.65]),
    box(0.35, 5.6, 0.25, [x + 4.4, FLOOR + 4.4, z + 1.65]),
  ]);
  const chimney = box(10.4, CEILING - FLOOR - 9.5, 2.2, [
    x,
    (CEILING + FLOOR + 9.5) / 2,
    BACK + 1.1,
  ]);
  const logs = [
    [-0.9, 0.9, 0.4],
    [0.9, 0.9, -0.5],
    [0, 1.5, 0.15],
    [0.2, 0.85, 1],
  ].map(([lx, ly, turn]) =>
    moved(
      new CylinderGeometry(0.42, 0.46, 4.2, 14),
      [x + lx * 0.6, FLOOR + ly, z + 0.2 + turn * 0.4],
      [0, turn, Math.PI / 2 + lx * 0.16],
    ),
  );
  const flames: Object3D[] = [];
  for (let i = 0; i < 26; i++) {
    const fx = roll.between(-1, 1);
    const size = (3.6 - Math.abs(fx) * 1.7) * roll.between(0.55, 1.05);
    flames.push(
      place(
        flame('fire', 1, roll.pick([7, 11, 17])),
        [x + fx * 1.9, FLOOR + 0.9 + roll() * 0.5, z + roll.between(-0.5, 0.7)],
        [0, roll() * 3, fx * -0.18],
        [size * 1.5, size, size * 0.8],
      ),
    );
  }
  const embers = Array.from({ length: 120 }, () =>
    matrix(
      [x + roll.between(-2.2, 2.2), FLOOR + 0.62, z + roll.between(-0.9, 1.1)],
      [0, 0, 0],
      roll.between(0.05, 0.16),
    ),
  );

  const stockings = [-3.6, -1.2, 1.2, 3.6].map((sx) =>
    place(stocking(), [x + sx, FLOOR + 8.9, z + 1.85], [0, roll.between(-0.2, 0.2), 0], 1.15),
  );
  const candles = [-5.6, -4.7, 4.9, 5.8].map((sx, i) =>
    place(
      candle(0.3, [1.6, 1.1, 1.3, 1.8][i], PAINT.wax),
      [x + sx, FLOOR + 9.58, z + 0.6],
      [0, 0, 0],
      1.1,
    ),
  );
  return group(
    solid(body, PAINT.stone),
    solid(chimney, PAINT.wall),
    solid(box(8, 8, 0.2, [x, FLOOR + 4, BACK + 0.3]), PAINT.soot),
    copies(new BoxGeometry(0.9, 0.46, 0.4), PAINT.brick, bricks),
    solid(merge(logs), PAINT.log),
    ...flames,
    copies(new SphereGeometry(1, 8, 6), lamp('fire', '#ff4a12', 9), embers),
    ...stockings,
    ...candles,
    place(wreath(), [x, FLOOR + 15, BACK + 2.45]),
  );
}

function stocking(): Group {
  const leg = tube(
    [v(0, -0.15, 0), v(0, -0.9, 0), v(0.04, -1.6, 0.05), v(0.35, -2.05, 0.2), v(0.85, -2.2, 0.4)],
    0.42,
    40,
    18,
  ).scale(1, 1, 0.5);
  return group(
    solid(
      merge([leg, new SphereGeometry(0.42, 18, 14).scale(1, 1, 0.5).translate(0.85, -2.2, 0.2)]),
      PAINT.wool,
    ),
    solid(
      new CylinderGeometry(0.52, 0.52, 0.5, 24).scale(1, 1, 0.55).translate(0, -0.1, 0),
      PAINT.fluff,
    ),
  );
}

function wreath(): Group {
  const roll = dice(33);
  const sprig = sprigGeometry(9, 1.2, 150, 0.36, 0.022);
  const places: Matrix4[] = [];
  const bulbs: Matrix4[] = [];
  for (let i = 0; i < 130; i++) {
    const a = roll() * Math.PI * 2;
    const r = 2.1 + roll.between(-0.3, 0.3);
    const at = v(Math.cos(a) * r, Math.sin(a) * r, roll.between(-0.2, 0.3));
    places.push(
      along(
        at,
        v(
          -Math.sin(a) + Math.cos(a) * roll.between(-0.2, 0.8),
          Math.cos(a) + Math.sin(a) * roll.between(-0.2, 0.8),
          roll.between(-0.1, 0.7),
        ),
        [1, 1, 1],
      ),
    );
    if (i % 4 === 0) bulbs.push(along(at.clone().setZ(0.65), v(0, 1, 0), [0.085, 0.11, 0.085]));
  }
  return group(
    copies(sprig, PAINT.needle, places),
    copies(new SphereGeometry(1, 8, 6), lamp('treeA', WARM[0], 46), bulbs),
    place(bow(1.2, PAINT.redSatin), [0, -2.1, 0.6], [Math.PI / 2, 0, 0]),
  );
}

function tree(): Group {
  const at: Triple = [-2.4, FLOOR, -18.5];
  const tall = 21;
  const wide = 5.5;
  const roll = dice(14);
  const sprigs = [3, 5, 7].map((seed) => sprigGeometry(seed, 2.2, 260, 0.42, 0.02));
  const places: Matrix4[][] = [[], [], []];
  const radius = (t: number) => wide * Math.pow(1 - t, 0.88) + 0.15;
  for (let i = 0; i < 1900; i++) {
    const t = 1 - Math.sqrt(roll());
    const a = roll() * Math.PI * 2;
    const deep = roll.between(0.45, 0.94);
    const r = radius(t) * deep;
    const out = v(Math.cos(a), roll.between(-0.28, 0.16), Math.sin(a));
    places[i % 3].push(
      along(
        v(Math.cos(a) * r, 1.6 + t * tall, Math.sin(a) * r),
        out,
        [1, roll.between(0.7, 1.1), 1],
        roll() * 3,
      ),
    );
  }
  const bead = new SphereGeometry(1, 10, 8);
  const bulbs: Record<'treeA' | 'treeB', Map<string, Matrix4[]>> = {
    treeA: new Map(),
    treeB: new Map(),
  };
  const total = 620;
  for (let i = 0; i < total; i++) {
    const t = Math.pow(i / total, 1.25);
    const a = i * 0.247;
    const r = radius(t) * roll.between(0.92, 1.05);
    const circuit = i % 2 ? 'treeA' : 'treeB';
    const tint =
      circuit === 'treeA' ? '#ffb056' : roll.pick(['#ff3a24', '#ffc14d', '#46e06a', '#4f8dff']);
    const list = bulbs[circuit].get(tint) ?? [];
    list.push(
      along(v(Math.cos(a) * r, 1.5 + t * tall, Math.sin(a) * r), v(0, 1, 0), [0.1, 0.13, 0.1]),
    );
    bulbs[circuit].set(tint, list);
  }
  const balls: Object3D[] = [];
  for (let i = 0; i < 120; i++) {
    const t = Math.pow(roll(), 1.4) * 0.93;
    const a = roll() * Math.PI * 2;
    const r = radius(t) * 1.0;
    balls.push(
      place(
        ornament(
          roll.pick([PAINT.redGlass, PAINT.gold, PAINT.satinGold, PAINT.redMatte, PAINT.pearl]),
          roll.between(0.34, 0.52),
          28,
        ),
        [Math.cos(a) * r, 1.1 + t * tall, Math.sin(a) * r],
      ),
    );
  }
  const star = new ExtrudeGeometry(starShape(5, 1.5, 0.66, 0.06), {
    depth: 0.25,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.14,
    bevelSegments: 2,
  });
  const gifts = [
    [-3.6, 4, 2.4, 1.6],
    [0.5, 5.6, 3, 2],
    [3.8, 4.4, 2.2, 2.6],
    [-1.6, 6.8, 2, 1.3],
    [5.6, 2.4, 2.6, 1.8],
    [2.4, 7.2, 1.8, 1.2],
  ].map(([gx, gz, size, high], i) =>
    place(
      gift(
        [size, high, size * 0.85],
        [PAINT.redPaper, PAINT.creamPaper, PAINT.greenPaper][i % 3],
        i % 3 === 1 ? PAINT.redSatin : PAINT.goldSatin,
      ),
      [gx, 0, gz],
      [0, i * 0.8, 0],
    ),
  );
  return place(
    group(
      solid(new CylinderGeometry(0.35, 0.6, tall, 12).translate(0, tall / 2, 0), PAINT.bark),
      ...sprigs.map((geometry, i) => copies(geometry, PAINT.needle, places[i])),
      ...(['treeA', 'treeB'] as const).flatMap((circuit) =>
        [...bulbs[circuit]].map(([tint, list]) => copies(bead, lamp(circuit, tint, 46), list)),
      ),
      ...balls,
      place(solid(star, lamp('treeA', '#ffcf7a', 7)), [0, tall + 2.6, 0], [0, 0.2, 0]),
      ...gifts,
    ),
    at,
  );
}

function nightWindow(): Group {
  const x = -14.6;
  const y = FLOOR + 10.5;
  const w = 7.6;
  const h = 12;
  const bars = merge([
    box(w + 0.8, 0.5, 0.6, [x, y - h / 2, BACK + 0.3]),
    box(w + 1.4, 0.35, 1.3, [x, y - h / 2 - 0.35, BACK + 0.5]),
    box(w + 0.8, 0.5, 0.6, [x, y + h / 2, BACK + 0.3]),
    box(0.5, h, 0.6, [x - w / 2, y, BACK + 0.3]),
    box(0.5, h, 0.6, [x + w / 2, y, BACK + 0.3]),
    box(0.22, h, 0.35, [x, y, BACK + 0.25]),
    ...[-0.5, 0, 0.5].map((t) => box(w, 0.22, 0.35, [x, y + t * h * 0.5, BACK + 0.25])),
  ]);
  const sky = group(
    place(solid(new PlaneGeometry(w, h * 0.5), lamp('room', '#16307a', 1.1)), [
      x,
      y + h * 0.25,
      BACK + 0.08,
    ]),
    place(solid(new PlaneGeometry(w, h * 0.25), lamp('room', '#2b4f9c', 2.0)), [
      x,
      y - h * 0.125,
      BACK + 0.08,
    ]),
    place(solid(new PlaneGeometry(w, h * 0.25), lamp('room', '#7f9fd8', 1.5)), [
      x,
      y - h * 0.375,
      BACK + 0.08,
    ]),
  );
  const cloth = (from: number, to: number) => {
    const folds: Vector3[] = [];
    for (let i = 0; i <= 30; i++)
      folds.push(v(from + ((to - from) * i) / 30, 0, Math.sin(i * 1.35) * 0.32));
    return band(folds, h + 2.4, () => v(0, 1, 0), 120).translate(x, y - 0.2, BACK + 1.1);
  };
  return group(
    sky,
    solid(bars, PAINT.stone),
    solid(
      merge([cloth(-w / 2 - 2.4, -w / 2 + 0.9), cloth(w / 2 - 0.9, w / 2 + 2.4)]),
      PAINT.curtain,
    ),
    solid(
      moved(
        new CylinderGeometry(0.14, 0.14, w + 6, 12),
        [x, y + h / 2 + 1.1, BACK + 1.1],
        [0, 0, Math.PI / 2],
      ),
      PAINT.brass,
    ),
  );
}

function seat(): Group {
  const chair = merge([
    box(5, 1.6, 4.6, [0, 2.2, 0]),
    box(5, 5.4, 1.2, [0, 4.6, -2.1], [-0.14, 0, 0]),
    box(1.1, 3.3, 4.6, [-2.6, 2.4, 0]),
    box(1.1, 3.3, 4.6, [2.6, 2.4, 0]),
    ...[-2.6, 2.6].map((x) =>
      moved(new CylinderGeometry(0.62, 0.62, 4.6, 20), [x, 4.1, 0], [Math.PI / 2, 0, 0]),
    ),
  ]);
  return place(
    group(
      solid(chair, PAINT.leather),
      place(solid(box(3, 2.6, 0.9, [0, 4.2, -1]), PAINT.wool), [0, 0, 0], [0, 0, 0]),
    ),
    [-11.5, FLOOR, -15],
    [0, 0.75, 0],
  );
}

/** Pine garlands on the mantel, always lit. */
function garlands(): Group {
  const roll = dice(52);
  const sprig = sprigGeometry(11, 1.3, 170, 0.38, 0.02);
  const places: Matrix4[] = [];
  const bulbs: Matrix4[] = [];
  const at = (t: number) =>
    v(0.4 + t * 13.2, FLOOR + 9.7 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.7, BACK + 3.75);
  for (let i = 0; i < 190; i++) {
    const p = at(i / 190).add(v(0, roll.between(-0.2, 0.25), roll.between(-0.2, 0.2)));
    places.push(
      along(
        p,
        v(roll.between(-1, 1), roll.between(-0.5, 0.5), roll.between(-0.1, 0.8)),
        [1, 1, 1],
        roll() * 3,
      ),
    );
    if (i % 3 === 0) bulbs.push(along(p.clone().add(v(0, 0, 0.45)), v(0, 1, 0), [0.08, 0.1, 0.08]));
  }
  return group(
    copies(sprig, PAINT.needle, places),
    copies(new SphereGeometry(1, 8, 6), lamp('treeA', WARM[0], 46), bulbs),
  );
}

/** What nobody sees until the person goes too far: strings everywhere, stars and a pair of lit reindeer. */
function party(): Group {
  const strings: Object3D[] = [];
  const add = (
    circuit: Circuit,
    from: Triple,
    to: Triple,
    sag: number,
    count: number,
    power = 30,
  ) =>
    strings.push(
      lights(
        circuit,
        v(...(from as [number, number, number])),
        v(...(to as [number, number, number])),
        sag,
        count,
        PARTY,
        0.15,
        power,
      ),
    );
  for (let i = 0; i < 12; i++) {
    const circuit = i % 2 ? 'partyA' : 'partyB';
    const x = -24 + i * 4;
    add(circuit, [x, CEILING - 1.4, BACK + 1.2], [x + 4, CEILING - 1.4, BACK + 1.2], 2.2, 16);
    add(i % 2 ? 'partyB' : 'partyA', [x, 9.5, BACK + 1.4], [x + 4, 9.5, BACK + 1.4], 1.6, 16);
  }
  for (let i = 0; i < 6; i++) {
    const circuit = i % 2 ? 'partyA' : 'partyB';
    add(circuit, [-26 + i * 9, CEILING - 1.3, BACK + 2], [-22 + i * 8, CEILING - 1.3, 8], 2.4, 34);
    add(
      circuit,
      [-26, 4 - i * 1.9, BACK + 1 + i * 0.1],
      [-11.5, 4.6 - i * 1.9, BACK + 1.3],
      0.9,
      30,
    );
  }
  // The ones that the lens catches: garlands of lamps over the tree and around the fireplace.
  for (let i = 0; i < 9; i++) {
    const x = -13.4 + i * 2.9;
    add(
      i % 2 ? 'partyA' : 'partyB',
      [x, 2.95, -11 - (i % 3)],
      [x + 2.9, 2.95, -11 - ((i + 1) % 3)],
      1.3,
      6,
      9,
    );
  }
  for (let i = 0; i < 4; i++)
    add(
      i % 2 ? 'partyA' : 'partyB',
      [4.6 + i * 0.4, 1.9 - i * 1.15, -14],
      [10.6, 2.5 - i * 1.15, -14],
      0.5,
      9,
      8,
    );
  for (const [i, x] of [-21.6, -12.4].entries())
    add(i ? 'partyA' : 'partyB', [x, 10, BACK + 1.7], [x, -5, BACK + 1.7], 0, 34);
  const stars = [
    [-23.4, 12.4, 'partyA'],
    [-10.6, 12.8, 'partyB'],
    [1.2, 12.6, 'partyA'],
    [14.8, 12, 'partyB'],
    [-19, -1.5, 'partyB'],
    [15.5, 4, 'partyA'],
    [-8.6, 0.6, 'partyB'],
    [6.4, -0.6, 'partyA'],
  ] as const;
  const shape = new ExtrudeGeometry(starShape(5, 1.1, 0.48, 0.05), {
    depth: 0.12,
    bevelEnabled: false,
  });
  return group(
    ...strings,
    ...stars.map(([x, y, circuit], i) =>
      place(solid(shape, lamp(circuit, '#ffd98a', 8)), [x, y, BACK + 1.5], [0, 0, i * 0.3]),
    ),
    place(reindeer('partyA'), [-10.2, FLOOR, -20.5], [0, 0.5, 0], 1.25),
    place(reindeer('partyB'), [15.6, FLOOR, -20], [0, -0.7, 0], 1.25),
  );
}

function reindeer(circuit: Circuit): Group {
  const line = (points: [number, number, number][], r = 0.07) =>
    tube(
      points.map((p) => v(...p)),
      r,
      30,
      6,
    );
  const body = merge([
    line([
      [-1.6, 3.4, 0],
      [-0.8, 3.75, 0],
      [0.4, 3.7, 0],
      [1.3, 3.9, 0],
      [1.9, 5.2, 0],
      [2.5, 5.6, 0],
      [3.1, 5.2, 0],
    ]),
    line([
      [-1.6, 3.4, 0],
      [-1, 2.8, 0],
      [0.4, 2.75, 0],
      [1.4, 3, 0],
      [2.1, 4.4, 0],
      [3.1, 5.2, 0],
    ]),
    line([
      [-1.5, 3.1, 0.35],
      [-1.7, 1.6, 0.35],
      [-1.5, 0, 0.35],
    ]),
    line([
      [-1.2, 3, -0.35],
      [-1.1, 1.6, -0.35],
      [-1, 0, -0.35],
    ]),
    line([
      [1.1, 2.9, 0.35],
      [1.15, 1.5, 0.35],
      [1.1, 0, 0.35],
    ]),
    line([
      [1.4, 3, -0.35],
      [1.9, 1.9, -0.35],
      [1.5, 1.1, -0.35],
    ]),
    line([
      [2.3, 5.6, 0.1],
      [2, 6.6, 0.5],
      [2.3, 7.6, 0.9],
    ]),
    line([
      [2.3, 5.6, -0.1],
      [2, 6.6, -0.5],
      [2.3, 7.6, -0.9],
    ]),
    line(
      [
        [2.02, 6.5, 0.45],
        [2.7, 7, 0.5],
      ],
      0.06,
    ),
    line(
      [
        [2.02, 6.5, -0.45],
        [2.7, 7, -0.5],
      ],
      0.06,
    ),
  ]);
  return group(
    solid(body, lamp(circuit, '#ffe2a8', 9)),
    place(solid(new SphereGeometry(0.22, 14, 10), lamp(circuit, '#ff1f1f', 18)), [3.15, 5.15, 0]),
  );
}

/** The photographer's soft light, behind the lens: it draws the shine on the glass. */
function softbox(): Group {
  const panel = new PlaneGeometry(1, 1);
  return group(
    facing(solid(panel, lamp('room', '#ffe9d2', 13)), [-9, 10, 8.5], [0, 0.6, -0.5], [6, 8, 1]),
    facing(solid(panel, lamp('room', '#bcd3ff', 5)), [12, 7, 3], [0.5, 0.6, -0.5], [3, 9, 1]),
    place(
      solid(
        lathe(
          [
            [1.2, 0],
            [1.6, -1.6],
            [0.001, -1.6],
          ],
          24,
        ),
        lamp('room', '#ffcf94', 3),
      ),
      [-22, 9.5, -2],
    ),
  );
}
