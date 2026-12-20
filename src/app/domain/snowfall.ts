import { between, Dice } from './dice';

/** How far from the center a flake can go. The glass starts right after. */
export const GLASS = 0.618;
/** Under the snow of the ground, where the flakes wait for the next shake. */
const FLOOR = -0.335;
const CALMS_IN = 2.6;
const LETTER_FLAKE = 0.0062;

/**
 * The snow inside the globe. Each flake follows the water: a shake makes the water turn, the turn
 * fades, and the snow falls again. When there is something to write, some flakes get a place to go.
 */
export class Snowfall {
  /** Four numbers for each flake: x, y, z and size. Size 0 is a flake at rest. */
  readonly flakes: Float32Array;
  private readonly speed: Float32Array;
  private readonly size: Float32Array;
  private readonly weight: Float32Array;
  private readonly phase: Float32Array;
  private readonly resting: Uint8Array;
  private letters: Float32Array | null = null;
  private turn = 0;
  private time = 0;
  private owed = 0;
  private next = 0;

  constructor(
    readonly count: number,
    private readonly roll: Dice = Math.random,
  ) {
    this.flakes = new Float32Array(count * 4);
    this.speed = new Float32Array(count * 3);
    this.size = new Float32Array(count);
    this.weight = new Float32Array(count);
    this.phase = new Float32Array(count);
    this.resting = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      this.size[i] = 0.0034 + 0.0058 * roll() ** 2.4;
      this.weight[i] = between(roll, 0.7, 1.3);
      this.phase[i] = roll() * Math.PI * 2;
      this.drop(i);
      this.flakes[i * 4 + 1] = between(roll, FLOOR, this.flakes[i * 4 + 1]);
      if (roll() > 0.35) this.rest(i);
    }
  }

  /** How fast the water turns, from 0 to about 1. */
  get storm(): number {
    return Math.abs(this.turn);
  }

  /** @param force from 0 to 1. @param side which way the water turns: 1 or -1. */
  shake(force: number, side = 1): void {
    this.turn = Math.max(-1, Math.min(1, this.turn + force * Math.sign(side)));
    for (let i = 0; i < this.count; i++) {
      if (this.resting[i] && this.roll() > force * 1.4) continue;
      this.resting[i] = 0;
      const at = i * 3;
      this.speed[at] += between(this.roll, -0.9, 0.9) * force;
      this.speed[at + 1] += between(this.roll, 0.3, 2.1) * force;
      this.speed[at + 2] += between(this.roll, -0.9, 0.9) * force;
      this.flakes[i * 4 + 3] = this.size[i];
    }
  }

  /** Sends the flakes to these points (x, y, z, x, y, z…). Null lets them fall. */
  write(points: Float32Array | null): void {
    if (!points && this.letters) {
      for (let i = 0; i < this.written; i++) {
        for (let c = 0; c < 3; c++) this.speed[i * 3 + c] = between(this.roll, -0.09, 0.09);
      }
    }
    this.letters = points;
    for (let i = 0; i < this.written; i++) {
      this.resting[i] = 0;
      this.flakes[i * 4 + 3] = this.size[i];
    }
  }

  /** How many flakes have a letter to make. */
  private get written(): number {
    return this.letters ? Math.min(this.count, this.letters.length / 3) : 0;
  }

  /** @param fall flakes that start to fall each second, with nobody shaking. */
  step(seconds: number, fall: number): void {
    const dt = Math.min(seconds, 0.05);
    this.time += dt;
    this.turn *= Math.exp(-dt / CALMS_IN);
    this.owed = Math.min(this.count, this.owed + fall * dt);
    const written = this.written;
    for (; this.owed >= 1; this.owed--) {
      this.next = (this.next + 1) % this.count;
      if (this.resting[this.next]) this.drop(this.next);
    }
    for (let i = 0; i < this.count; i++) {
      if (i < written) this.fly(i, dt);
      else if (!this.resting[i]) this.drift(i, dt);
    }
  }

  private fly(i: number, dt: number): void {
    const { flakes, speed, phase } = this;
    const letters = this.letters!;
    // Some arrive before others, so that the name appears as if blown by the wind.
    const pull = 9 + 9 * (phase[i] / (Math.PI * 2));
    for (let c = 0; c < 3; c++) {
      const at = i * 3 + c;
      const goal = letters[at] + 0.0011 * Math.sin(this.time * 2.1 + phase[i] + c * 2);
      speed[at] +=
        ((goal - flakes[i * 4 + c]) * pull - speed[at] * 2 * Math.sqrt(pull) * 0.92) * dt;
      flakes[i * 4 + c] += speed[at] * dt;
    }
    this.contain(i);
    flakes[i * 4 + 3] += (LETTER_FLAKE - flakes[i * 4 + 3]) * Math.min(1, dt * 3);
  }

  private drift(i: number, dt: number): void {
    const { flakes, speed, phase, time } = this;
    const at = i * 4;
    const [x, y, z] = [flakes[at], flakes[at + 1], flakes[at + 2]];
    const out = Math.hypot(x, z);
    const { turn, storm } = this;
    const p = phase[i];
    const wander = 0.022 + storm * 0.3;
    const water = [
      -z * turn * 3.4 + wander * Math.sin(y * 9 + time * 1.1 + p),
      // Up in the middle and down by the glass, as in a cup that someone stirred.
      storm * 0.95 * (0.42 - out) * 1.8 -
        0.088 * this.weight[i] +
        wander * 0.5 * Math.sin(x * 11 + time * 1.7 + p * 2),
      x * turn * 3.4 + wander * Math.cos(y * 8 - time * 0.9 + p),
    ];
    const follow = Math.min(1, dt * 3.2);
    for (let c = 0; c < 3; c++) {
      speed[i * 3 + c] += (water[c] - speed[i * 3 + c]) * follow;
      flakes[at + c] += speed[i * 3 + c] * dt;
    }
    this.contain(i);
    flakes[at + 3] += (this.size[i] - flakes[at + 3]) * Math.min(1, dt * 3);
    if (flakes[at + 1] < FLOOR && speed[i * 3 + 1] < 0) this.rest(i);
  }

  /** The flakes slide on the glass. */
  private contain(i: number): void {
    const { flakes, speed } = this;
    const at = i * 4;
    const far = Math.hypot(flakes[at], flakes[at + 1], flakes[at + 2]);
    if (far <= GLASS) return;
    let outwards = 0;
    for (let c = 0; c < 3; c++) {
      flakes[at + c] *= GLASS / far;
      outwards += (speed[i * 3 + c] * flakes[at + c]) / GLASS;
    }
    for (let c = 0; c < 3; c++)
      speed[i * 3 + c] -= (Math.max(0, outwards) * flakes[at + c]) / GLASS;
  }

  private rest(i: number): void {
    this.resting[i] = 1;
    this.flakes[i * 4 + 1] = FLOOR;
    this.flakes[i * 4 + 3] = 0;
    this.speed.fill(0, i * 3, i * 3 + 3);
  }

  /** Starts again from the top. */
  private drop(i: number): void {
    const { flakes, roll } = this;
    const angle = roll() * Math.PI * 2;
    const out = Math.sqrt(roll()) * GLASS * 0.93;
    flakes[i * 4] = Math.cos(angle) * out;
    flakes[i * 4 + 1] = Math.sqrt(GLASS ** 2 - out ** 2) * 0.97;
    flakes[i * 4 + 2] = Math.sin(angle) * out;
    flakes[i * 4 + 3] = this.size[i];
    this.resting[i] = 0;
  }
}
