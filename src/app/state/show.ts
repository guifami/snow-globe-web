import { Dice } from '../domain/dice';
import { Level, LEVELS } from '../domain/exaggeration';
import { Fireworks } from '../domain/fireworks';
import { DARK, Lights, SWITCHES } from '../domain/lights';
import { lightsAt, warmUp } from '../domain/light-show';
import { Snowfall } from '../domain/snowfall';
import { Moment } from '../ports/theater';

/** Before someone opens the gift: the moon in the window and what is left of the fire. */
const ASLEEP: Lights = { ...DARK, room: 0.75, fire: 0.3 };
/** Seconds to turn on every switch, one after the other. */
const DAWN = 3.4;
/** Beats per second of the lamps when there is no music. */
const OWN_BEAT = 0.8;
const WRITES_AFTER = 1.5;
const READS_FOR = 7;

export interface ShowOptions {
  flakes: number;
  /** For who asked the system for less movement. */
  calm: boolean;
  roll?: Dice;
}

/** Runs the globe: at each frame, says how everything is. It does not know how to draw. */
export class Show {
  private readonly snow: Snowfall;
  private readonly fireworks: Fireworks;
  private readonly calm: boolean;
  private level: Level = LEVELS[0];
  private awake = false;
  private dawn = 0;
  private time = 0;
  private lights = ASLEEP;
  private name: Float32Array | null = null;
  /** Seconds until the snow writes, and then until it falls. */
  private writes = Infinity;
  private falls = Infinity;
  private ink = 0;
  private gilded = 0;
  private speed = 0;
  private rockets = 0;
  private lastBeat = 0;
  private held = false;
  private whirl = 0;
  private tiltSpeed = 0;
  private liftSpeed = 0;
  private readonly rides = { train: 0.14, wheel: 0, sleigh: 0.34, skaters: 0, flying: 0 };
  private readonly pose = { spin: 0, tilt: 0, lift: 0 };

  constructor({ flakes, calm, roll = Math.random }: ShowOptions) {
    this.snow = new Snowfall(flakes, roll);
    this.fireworks = new Fireworks(roll);
    this.calm = calm;
  }

  /** Is there still something in the air? */
  get writing(): boolean {
    return this.falls !== Infinity;
  }

  setLevel(index: number): void {
    this.level = LEVELS[index];
  }

  wake(): void {
    this.awake = true;
  }

  /** What the snow writes after each shake. */
  spell(points: Float32Array | null): void {
    this.name = points;
    if (this.writing) this.letFall();
  }

  /** @param force from 0 to 1. @param side 1 or -1. */
  shake(force: number, side = 1): void {
    if (this.writing) this.letFall();
    this.snow.shake(this.calm ? force * 0.4 : force, side);
    this.writes = WRITES_AFTER;
    if (this.calm) return;
    this.tiltSpeed += side * force * 1.9;
    this.liftSpeed += force * 0.95;
  }

  /** The finger turns the village. Radians. */
  turn(angle: number, seconds: number): void {
    this.held = true;
    this.pose.spin += angle;
    this.whirl = this.whirl * 0.6 + (angle / Math.max(seconds, 0.008)) * 0.4;
    if (Math.abs(this.whirl) > 5)
      this.snow.shake(Math.min(0.06, Math.abs(angle)), -Math.sign(angle));
  }

  letGo(): void {
    this.held = false;
    if (this.calm) this.whirl = 0;
  }

  /** @param music beats of the song so far, or null when nothing plays. */
  advance(seconds: number, music: number | null): Moment {
    const dt = Math.min(seconds, 0.05);
    this.time += dt;
    const beat = music ?? this.time * OWN_BEAT;
    this.light(dt, beat);
    this.write(dt);
    this.snow.step(dt, this.level.snow * (this.calm ? 0.4 : 1));
    this.celebrate(dt, beat);
    this.ride(dt);
    this.hold(dt);
    return {
      time: this.time,
      lights: this.dimmed(),
      flakes: this.snow.flakes,
      sparks: this.fireworks.sparks,
      flash: this.fireworks.flash * this.lights.partyA,
      gilded: this.gilded,
      glare: this.ink * 0.95,
      rides: this.rides,
      pose: this.pose,
    };
  }

  private light(dt: number, beat: number): void {
    if (!this.awake) {
      this.lights = warmUp(this.lights, ASLEEP, dt, 1.2);
      return;
    }
    this.dawn = Math.min(1, this.dawn + dt / DAWN);
    const goal = lightsAt(this.level, this.time, beat, this.calm);
    SWITCHES.forEach((name, i) => {
      if (i / SWITCHES.length > this.dawn) goal[name] = ASLEEP[name];
    });
    this.lights = warmUp(this.lights, goal, dt, 5);
    this.gilded += ((this.level.gilded ? 1 : 0) - this.gilded) * Math.min(1, dt * 1.6);
  }

  /** While the snow writes, the lamps behind the letters rest. */
  private dimmed(): Lights {
    const { lights, ink } = this;
    if (ink < 0.01) return lights;
    const inside = 1 - 0.55 * ink;
    const room = 1 - 0.3 * ink;
    return {
      ...lights,
      treeA: lights.treeA * room,
      treeB: lights.treeB * room,
      partyA: lights.partyA * room,
      partyB: lights.partyB * room,
      homes: lights.homes * inside,
      gold: lights.gold * inside,
      colors: lights.colors * inside,
      fairA: lights.fairA * inside,
      fairB: lights.fairB * inside,
    };
  }

  private write(dt: number): void {
    this.writes -= dt;
    this.falls -= dt;
    if (this.writes <= 0) {
      this.writes = Infinity;
      if (this.name?.length) {
        this.snow.write(this.name);
        this.falls = READS_FOR;
      }
    }
    if (this.falls <= 0) this.letFall();
    this.ink += ((this.writing ? 1 : 0) - this.ink) * Math.min(1, dt * 1.8);
  }

  private letFall(): void {
    this.snow.write(null);
    this.falls = Infinity;
  }

  private celebrate(dt: number, beat: number): void {
    if (this.awake && this.dawn === 1) {
      this.rockets += Math.max(0, Math.min(1, beat - this.lastBeat)) * this.level.fireworks;
    }
    this.lastBeat = beat;
    if (this.rockets >= 1) {
      this.rockets = 0;
      this.fireworks.launch();
    }
    this.fireworks.step(dt);
  }

  private ride(dt: number): void {
    const { rides, level } = this;
    const speed = this.awake && !this.calm ? level.rides : 0;
    this.speed += (speed - this.speed) * Math.min(1, dt * 1.2);
    rides.train += this.speed * dt * 0.042;
    rides.wheel += this.speed * dt * 0.036;
    rides.skaters += this.speed * dt * 0.075;
    const out = this.awake && level.flying ? 1 : 0;
    rides.flying += (out - rides.flying) * Math.min(1, dt * 0.9);
    if (!this.calm) rides.sleigh += rides.flying * dt * (0.035 + this.speed * 0.02);
  }

  private hold(dt: number): void {
    const { pose } = this;
    if (!this.held) {
      pose.spin += this.whirl * dt;
      this.whirl *= Math.exp(-dt * 1.1);
    }
    // A spring brings the globe back to the table.
    this.tiltSpeed += (-pose.tilt * 210 - this.tiltSpeed * 7.5) * dt;
    pose.tilt += this.tiltSpeed * dt;
    this.liftSpeed -= 5.2 * dt;
    pose.lift += this.liftSpeed * dt;
    if (pose.lift < 0) {
      pose.lift = 0;
      this.liftSpeed = Math.abs(this.liftSpeed) > 0.22 ? Math.abs(this.liftSpeed) * 0.32 : 0;
    }
  }
}
