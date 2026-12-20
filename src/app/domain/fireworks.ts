import { between, Dice } from './dice';

const ROCKETS = 7;
const RAYS = 96;
const LIFE = 1.5;
const INKS = [
  [1, 0.72, 0.28],
  [1, 0.16, 0.12],
  [0.2, 1, 0.36],
  [0.28, 0.5, 1],
  [1, 0.3, 0.8],
] as const;

/** Very small fireworks, for who wanted the last step of the dial. */
export class Fireworks {
  /** Seven numbers for each spark: x, y, z, size, red, green and blue. */
  readonly sparks = new Float32Array(ROCKETS * RAYS * 7);
  private readonly from = new Float32Array(ROCKETS * 3);
  private readonly speed = new Float32Array(ROCKETS * RAYS * 3);
  private readonly age = new Float32Array(ROCKETS).fill(LIFE);
  private readonly ink = new Uint8Array(ROCKETS);
  private next = 0;

  constructor(private readonly roll: Dice = Math.random) {}

  /** How much light they throw on the village now, from 0 to 1. */
  get flash(): number {
    return this.age.reduce((most, age) => Math.max(most, (1 - age / LIFE) ** 3), 0);
  }

  launch(): void {
    const { roll } = this;
    const rocket = this.next;
    this.next = (this.next + 1) % ROCKETS;
    const angle = roll() * Math.PI * 2;
    const out = between(roll, 0.16, 0.34);
    this.from.set(
      [Math.cos(angle) * out, between(roll, 0.2, 0.38), Math.sin(angle) * out],
      rocket * 3,
    );
    this.ink[rocket] = Math.floor(roll() * INKS.length);
    this.age[rocket] = 0;
    for (let i = 0; i < RAYS; i++) {
      // A sphere with its points well spread (golden angle).
      const up = 1 - (2 * (i + 0.5)) / RAYS;
      const flat = Math.sqrt(1 - up * up);
      const force = 0.34 * between(roll, 0.8, 1);
      const way = [
        Math.cos(i * 2.39996) * flat * force,
        up * force,
        Math.sin(i * 2.39996) * flat * force,
      ];
      this.speed.set(way, (rocket * RAYS + i) * 3);
    }
  }

  step(seconds: number): void {
    for (let rocket = 0; rocket < ROCKETS; rocket++) {
      const age = (this.age[rocket] = Math.min(LIFE, this.age[rocket] + seconds));
      // The water stops the sparks quickly. Then they sink.
      const reach = (1 - Math.exp(-age * 3.2)) / 3.2;
      const fade = 1 - age / LIFE;
      const [r, g, b] = INKS[this.ink[rocket]];
      for (let i = 0; i < RAYS; i++) {
        const at = rocket * RAYS + i;
        const twinkle = age > 0.5 ? 0.55 + 0.45 * Math.sin(age * 38 + i * 1.7) : 1;
        const light = fade ** 1.6 * twinkle * 9;
        this.sparks.set(
          [
            this.from[rocket * 3] + this.speed[at * 3] * reach,
            this.from[rocket * 3 + 1] + this.speed[at * 3 + 1] * reach - 0.05 * age * age,
            this.from[rocket * 3 + 2] + this.speed[at * 3 + 2] * reach,
            fade ? 0.0072 * (0.45 + 0.55 * fade) : 0,
            r * light,
            g * light,
            b * light,
          ],
          at * 7,
        );
      }
    }
  }
}
