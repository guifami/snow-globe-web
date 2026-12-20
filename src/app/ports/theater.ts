import { Lights } from '../domain/lights';

/** One instant of the globe, with all that the scene needs to draw it. */
export interface Moment {
  /** Seconds since the page opened. */
  time: number;
  lights: Lights;
  /** x, y, z and size of each flake. */
  flakes: Float32Array;
  /** x, y, z, size, red, green and blue of each spark. */
  sparks: Float32Array;
  /** The light that the fireworks throw on the snow. */
  flash: number;
  /** From white snow, 0, to golden snow, 1. */
  gilded: number;
  /** How bright the flakes are while they write. */
  glare: number;
  rides: Rides;
  pose: Pose;
}

export interface Rides {
  /** Turns already made by each one. */
  train: number;
  wheel: number;
  sleigh: number;
  skaters: number;
  /** From 0, put away, to 1, out in the open. */
  flying: number;
}

/** How the hand holds the globe. */
export interface Pose {
  /** How much the village turned, in radians. */
  spin: number;
  tilt: number;
  lift: number;
}

/** The ice over the glass: 255 is frozen and 0 is clear. */
export interface Ice {
  size: number;
  film: Uint8Array;
}

export interface Circle {
  x: number;
  y: number;
  radius: number;
}

export interface Scene {
  draw(moment: Moment): void;
  /** Cuts a text in the brass plate. */
  engrave(text: string, below: string): void;
  freeze(ice: Ice | null): void;
  /** Where the glass is on the canvas, in pixels of the page. */
  glass(): Circle;
  photograph(moment: Moment): Promise<Blob>;
  dispose(): void;
}

/** Who knows how to put the globe on a canvas. */
export abstract class Theater {
  /** Rejects when the browser cannot draw it. `progress` goes from 0 to 1. */
  abstract open(canvas: HTMLCanvasElement, progress: (done: number) => void): Promise<Scene>;
}
