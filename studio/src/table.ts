// The table of the photo: the globe stands at the origin, over the wood.
import { BoxGeometry, Group, Matrix4, SphereGeometry } from 'three/webgpu';
import { copies, dice, group, matrix, place, solid, Triple } from './kit';
import { PAINT, walnut } from './paint';
import {
  bell,
  candle,
  candyCane,
  cinnamonBundle,
  cookie,
  gift,
  mug,
  ornament,
  pineconeGeometry,
  sprigGeometry,
} from './props';

export function table(): Group {
  const top = new BoxGeometry(22, 0.5, 11).translate(0, -0.25, 1.2);
  const sprigs = [1, 2, 3].map((seed) => sprigGeometry(seed, 1.9, 1500));
  const branches: Matrix4[][] = [[], [], []];
  const branch = (kind: number, at: Triple, turn: number, lift = 0.08, size = 1) =>
    branches[kind].push(matrix(at, [Math.PI / 2 - lift, 0, turn], size));

  // Behind, on both sides, the green goes around the globe without touching it.
  const roll = dice(21);
  for (let i = 0; i < 120; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * roll.between(0.75, 6.4);
    const back = -1.15 - roll.between(0, 1.6) - Math.abs(x) * 0.1;
    const high = roll();
    branch(
      i % 3,
      [x, 0.06 + high * 0.42, back],
      roll.between(-3, 3),
      roll.between(-0.1, 0.3) + high * 0.45,
      roll.between(0.7, 1.1),
    );
  }
  branch(0, [-1.3, 0.06, -0.9], 1.1, 0.12);
  branch(1, [1.5, 0.06, -0.85], -1.0, 0.14);
  branch(2, [-2.3, 0.06, -0.2], 1.5, 0.1, 0.9);
  // In front, close to the lens, almost only a blur.
  branch(1, [-3.9, 0.06, 2.3], -0.9, 0.12, 1.1);
  branch(2, [3.4, 0.06, 2.5], 0.8, 0.14, 1.1);

  const cones = [
    matrix([-1.55, 0.2, 0.08], [0.2, 0.4, 1.35], 0.56),
    matrix([2.9, 0.22, -0.1], [0.1, 1.2, -1.3], 0.6),
    matrix([-3.0, 0.22, -0.55], [0.4, 0, 1.2], 0.7),
    matrix([1.36, 0.14, 0.98], [0.25, 2.1, 1.42], 0.42),
    matrix([-1.3, 0.46, -1.4], [0.5, 0.7, 0.3], 0.6),
  ];

  const sugar: Matrix4[] = [];
  for (let i = 0; i < 2600; i++) {
    const a = roll() * Math.PI * 2;
    const r = 0.75 + Math.pow(roll(), 1.8) * 3.2;
    const s = roll.between(0.002, 0.0075);
    sugar.push(
      matrix(
        [Math.cos(a) * r * 1.2, s * 0.6, Math.sin(a) * r * 0.75],
        [roll() * 3, roll() * 3, 0],
        s,
      ),
    );
  }

  return group(
    solid(top, walnut()),
    ...sprigs.map((geometry, i) =>
      copies(geometry, i === 2 ? PAINT.needleLight : PAINT.needle, branches[i]),
    ),
    copies(pineconeGeometry(4), PAINT.cone, cones),
    copies(new SphereGeometry(1, 6, 5), PAINT.snow, sugar),

    // Near the globe
    place(ornament(PAINT.redGlass, 0.34), [1.38, 0.34, -0.42], [0.5, 0.4, -1.1]),
    place(ornament(PAINT.satinGold, 0.24), [1.66, 0.24, 0.2], [1.2, 0.2, 0.9]),
    place(ornament(PAINT.gold, 0.21), [-1.24, 0.21, -0.26], [0.9, 0.3, 1.2]),
    place(ornament(PAINT.redGlass, 0.17), [-1.1, 0.17, 0.42], [0.9, 0.2, -1.0]),
    place(ornament(PAINT.greenGlass, 0.14), [1.16, 0.14, 0.62], [1.3, 0.5, 0.4]),
    place(ornament(PAINT.redMatte, 0.3), [-1.72, 0.3, -0.95], [0.2, 0.5, 0.8]),
    place(ornament(PAINT.gold, 0.16), [0.98, 0.5, -0.92], [0.9, 0.3, 0.2]),
    place(ornament(PAINT.redGlass, 0.2), [-0.92, 0.48, -1.02], [0.2, 0.3, 0.6]),
    // Right
    place(ornament(PAINT.greenGlass, 0.3), [2.1, 0.3, -0.35], [0.4, 0, -0.7]),
    place(ornament(PAINT.redGlass, 0.26), [2.35, 0.72, -0.75], [0.3, 0.2, -0.5]),
    place(ornament(PAINT.gold, 0.36), [2.8, 0.36, -0.55], [0.7, 0, -0.4]),
    place(ornament(PAINT.pearl, 0.22), [2.62, 0.22, 0.28], [0.8, 0, 0.6]),
    place(ornament(PAINT.redMatte, 0.4), [3.6, 0.4, -0.6], [0.8, 0, 0.6]),
    place(ornament(PAINT.redGlass, 0.36), [2.75, 0.36, 1.9], [0.9, 0.5, -0.9]),
    // Left
    place(ornament(PAINT.pearl, 0.23), [-2.35, 0.23, -0.3], [0.8, 0, 0.6]),
    place(ornament(PAINT.gold, 0.3), [-2.62, 0.3, -1.0], [0.4, 0, 0.6]),
    place(ornament(PAINT.greenGlass, 0.24), [-2.1, 0.66, -1.35], [0.4, 0, 0.6]),
    place(ornament(PAINT.redGlass, 0.42), [-3.5, 0.42, -1.2], [0.3, 0, 0.9]),
    place(ornament(PAINT.satinGold, 0.3), [-4.3, 0.3, -0.8], [0.3, 0, 0.9]),
    place(ornament(PAINT.gold, 0.26), [-3.0, 0.26, 1.75], [1.1, 0.2, 0.7]),

    place(bell(0.4), [1.62, 0.18, 0.98], [1.25, 0, -0.9]),
    place(bell(0.3), [2.1, 0.14, 1.2], [1.4, 0, 0.6]),
    place(cinnamonBundle(), [-1.95, 0, 0.82], [0, 1.05, 0], 0.7),
    place(cookie(0.8), [2.9, 0.03, 1.05], [0, 0.4, 0]),
    place(cookie(0.7), [3.25, 0.06, 0.72], [0.12, 1.3, 0]),
    place(solid(candyCane(1.15), PAINT.candy), [-2.5, 0.06, 1.05], [Math.PI / 2, 0, -0.9]),
    place(mug(), [-3.75, 0, 0.1], [0, 2.5, 0], 0.95),

    place(candle(0.3, 1.25, PAINT.wax), [1.95, 0, -1.55]),
    place(candle(0.3, 0.8, PAINT.redWax), [2.75, 0, -1.6]),
    place(candle(0.26, 0.95, PAINT.wax), [-1.95, 0, -1.9]),

    place(gift([1.7, 1.1, 1.5], PAINT.greenPaper, PAINT.goldSatin), [4.1, 0, -2.2], [0, 0.5, 0]),
    place(gift([1.2, 0.8, 1.2], PAINT.redPaper, PAINT.goldSatin), [4.0, 1.1, -2.25], [0, 0.1, 0]),
    place(gift([1.5, 0.9, 1.3], PAINT.redPaper, PAINT.goldSatin), [-4.6, 0, -2.3], [0, -0.4, 0]),
  );
}
