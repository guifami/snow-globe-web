// What the studio and the page must agree on, so that the live globe fits in the photo. 1 = 10 cm.

export const GLOBE = {
  /** Radius of the glass. */
  radius: 0.66,
  /** Height of the center of the glass over the table. */
  center: 1.02,
  /** Outline of the turned base, from the table up. */
  profile: [
    [0.001, 0],
    [0.7, 0],
    [0.72, 0.012],
    [0.722, 0.05],
    [0.705, 0.066],
    [0.685, 0.07],
    [0.68, 0.085],
    [0.672, 0.12],
    [0.645, 0.16],
    [0.62, 0.2],
    [0.607, 0.25],
    [0.6, 0.3],
    [0.597, 0.34],
    [0.6, 0.37],
    [0.612, 0.392],
    [0.628, 0.4],
    [0.636, 0.415],
    [0.634, 0.432],
    [0.618, 0.444],
    [0.598, 0.45],
    [0.585, 0.462],
    [0.57, 0.5],
    [0.55, 0.53],
    [0.001, 0.53],
  ] as [number, number][],
};

/** The brass plate, a strip of a cylinder that looks to the lens. */
export const PLATE = { width: 0.6, height: 0.155, y: 0.265, radius: 0.672 };

export interface Frame {
  /** Width over height of the photo. */
  aspect: number;
  /** Vertical angle of the lens, in degrees. */
  angle: number;
  /** Where the globe's axis falls in the photo, from 0 to 1. */
  across: number;
  down: number;
}

export const LENS = { eye: [0, 2.35, 6.6], aim: [0, 1.0, 0], aperture: 0.34 } as const;

/** One photo for wide screens, with room for the text on the left, and one for phones, with room below. */
export const FRAMES: Record<'wide' | 'tall', Frame> = {
  wide: { aspect: 16 / 9, angle: 24.5, across: 0.655, down: 0.53 },
  tall: { aspect: 0.6, angle: 30, across: 0.5, down: 0.37 },
};
