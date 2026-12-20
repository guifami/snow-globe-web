// Where each thing goes. Angles start at +X and open towards the viewer (+Z).
import { Matrix4 } from 'three/webgpu';
import { dice, matrix } from '../kit';
import { candyGate, church, house, lamppost } from './buildings';
import { Clay } from './clay';
import { ground, POND, RAIL, snowField } from './ground';
import { greatTree, parcel, pine, snowman } from './nature';
import {
  balloon,
  bigWheel,
  cabin,
  deer,
  engine,
  rails,
  skaters,
  sleigh,
  wagon,
  wheelStand,
} from './rides';

const at = (angle: number, r: number, turn = 0, lift = 0, scale = 1): Matrix4 => {
  const a = (angle * Math.PI) / 180;
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  return matrix([x, ground(x, z) + lift, z], [0, Math.PI / 2 - a + turn, 0], scale);
};

export const WHEEL = { angle: 316, r: 0.335, size: 0.148, high: 0.172 };

/** What stays in its place. */
export function village(): Clay {
  const roll = dice(2025);
  const clay = snowField();
  clay.join(greatTree(0.6, 0.205, roll), matrix([0, ground(0, 0) - 0.02, 0]));

  clay.join(
    house(
      {
        wall: '#d99a2b',
        roof: '#5b2a1e',
        door: '#1f5a3a',
        w: 0.135,
        d: 0.12,
        h: 0.092,
        peak: 0.082,
        shutters: '#1f5a3a',
      },
      roll,
    ),
    at(44, 0.375, -0.12),
  );
  clay.join(
    house(
      {
        wall: '#b02a24',
        roof: '#39424c',
        door: '#f0e6d2',
        w: 0.13,
        d: 0.12,
        h: 0.088,
        peak: 0.088,
        dormer: true,
      },
      roll,
    ),
    at(141, 0.372, 0.15),
  );
  clay.join(
    house(
      {
        wall: '#2f7d80',
        roof: '#4a2f1d',
        door: '#c20d18',
        w: 0.14,
        d: 0.12,
        h: 0.095,
        peak: 0.075,
        shop: true,
      },
      roll,
    ),
    at(187, 0.382, 0),
  );
  clay.join(church(roll), at(229, 0.36, 0));
  clay.join(
    house(
      {
        wall: '#efe0bd',
        roof: '#6b2418',
        door: '#2d5fa8',
        w: 0.14,
        d: 0.12,
        h: 0.1,
        peak: 0.095,
        timber: true,
      },
      roll,
    ),
    at(273, 0.378, 0),
  );
  clay.join(
    house(
      {
        wall: '#d7788a',
        roof: '#4a2f1d',
        door: '#f0e6d2',
        w: 0.13,
        d: 0.115,
        h: 0.09,
        peak: 0.08,
        shop: true,
      },
      roll,
    ),
    at(358, 0.384, 0),
  );
  clay.join(wheelStand(WHEEL.high), at(WHEEL.angle, WHEEL.r));

  clay.join(candyGate(), at(88, 0.442));
  clay.join(snowman(), at(70, 0.43, 0.15, 0, 1.08));
  for (const [angle, r] of [
    [79, 0.395],
    [97, 0.395],
    [78, 0.3],
    [102, 0.3],
    [20, 0.425],
    [165, 0.43],
    [208, 0.43],
    [252, 0.44],
    [296, 0.44],
    [338, 0.43],
    [118, 0.33],
    [63, 0.31],
  ])
    clay.join(lamppost(), at(angle, r));

  for (const [angle, r, h] of [
    [58, 0.452, 0.1],
    [30, 0.448, 0.13],
    [17, 0.35, 0.16],
    [66, 0.35, 0.115],
    [123, 0.452, 0.11],
    [158, 0.452, 0.14],
    [163, 0.33, 0.17],
    [171, 0.452, 0.09],
    [203, 0.452, 0.12],
    [209, 0.3, 0.18],
    [246, 0.452, 0.13],
    [250, 0.31, 0.19],
    [256, 0.45, 0.095],
    [289, 0.452, 0.14],
    [294, 0.33, 0.17],
    [300, 0.45, 0.1],
    [334, 0.45, 0.12],
    [340, 0.31, 0.165],
    [343, 0.452, 0.09],
    [12, 0.452, 0.1],
    [129, 0.3, 0.13],
    [52, 0.285, 0.12],
    [183, 0.28, 0.14],
  ])
    clay.join(pine(h * 1.05, roll), at(angle, r, roll() * 3, -0.004));

  const tints = [
    ['#c20d18', '#f0bd57'],
    ['#f1e9dc', '#c20d18'],
    ['#12542f', '#f0bd57'],
    ['#2d5fa8', '#f1e9dc'],
    ['#e8b04a', '#c20d18'],
  ];
  for (let i = 0; i < 26; i++)
    clay.join(
      parcel(roll.between(0.016, 0.03), tints[i % 5][0], tints[i % 5][1]),
      at(i * 13.8 + roll() * 6, roll.between(0.175, 0.225), roll(), -0.002),
    );

  clay.join(rails(RAIL, ground(RAIL, 0)), new Matrix4());
  return clay;
}

/** What moves, each piece at the origin. The page puts them in motion. */
export function movers(): Record<string, Clay> {
  return {
    engine: engine(),
    wagonGifts: wagon('gifts'),
    wagonPeople: wagon('people'),
    wheel: bigWheel(WHEEL.size),
    cabinRed: cabin('#c20d18'),
    cabinGreen: cabin('#12705a'),
    cabinGold: cabin('#e8a63a'),
    sleigh: sleigh(),
    deerFirst: deer(true),
    deer: deer(false),
    balloonRed: balloon('#c20d18', '#f4ecdf'),
    balloonGreen: balloon('#12603a', '#f0bd57'),
    skaters: skaters(),
  };
}

/** Where the moving things rest, for the studio's portraits. */
export function stage(): Clay {
  const parts = movers();
  const clay = new Clay();
  const y = ground(RAIL, 0) + 0.0065;
  const ride = (name: string, angle: number) => {
    const a = (angle * Math.PI) / 180;
    clay.join(
      parts[name],
      matrix([Math.cos(a) * RAIL, y, Math.sin(a) * RAIL], [0, -a + Math.PI, 0]),
    );
  };
  ride('engine', 62);
  ['wagonGifts', 'wagonPeople', 'wagonGifts', 'wagonPeople'].forEach((name, i) =>
    ride(name, 62 + 8.6 + i * 7.4),
  );
  const wheel = at(WHEEL.angle, WHEEL.r, 0, WHEEL.high);
  clay.join(parts['wheel'], wheel);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    clay.join(
      parts[['cabinRed', 'cabinGreen', 'cabinGold'][i % 3]],
      wheel.clone().multiply(matrix([Math.cos(a) * WHEEL.size, Math.sin(a) * WHEEL.size, 0])),
    );
  }
  clay.join(parts['skaters'], matrix([POND.x, ground(POND.x, POND.z) + 0.002, POND.z]));
  const fly = (name: string, angle: number, lift = 0) => {
    const a = (angle * Math.PI) / 180;
    clay.join(
      parts[name],
      matrix([Math.cos(a) * 0.4, 0.19 + lift, Math.sin(a) * 0.4], [0.12, -a, 0]),
    );
  };
  fly('sleigh', 112);
  fly('deer', 120, 0.004);
  fly('deer', 125.6, 0.008);
  fly('deerFirst', 131.2, 0.012);
  clay.join(parts['balloonRed'], matrix([0.31, 0.16, 0.18], [0, 0, 0], 1.25));
  clay.join(parts['balloonGreen'], matrix([-0.36, 0.2, -0.1], [0, 0.4, 0], 1.1));
  return clay;
}

/** Where the moving things belong, for the page. */
export function spots() {
  const a = (WHEEL.angle * Math.PI) / 180;
  const [x, z] = [Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r];
  return {
    rail: { radius: RAIL, y: ground(RAIL, 0) + 0.0065 },
    pond: { at: [POND.x, ground(POND.x, POND.z) + 0.002, POND.z], radius: POND.r },
    wheel: { at: [x, ground(x, z) + WHEEL.high, z], turn: Math.PI / 2 - a, radius: WHEEL.size },
  };
}
