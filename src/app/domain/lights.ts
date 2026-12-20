/** Every switch of the room and of the globe, from 0 (off) to 1 (as in the photo), and a little more. */
export interface Lights {
  /** The moon and the lamp that nobody sees. */
  room: number;
  fire: number;
  candles: number;
  /** The big tree behind the table has two strings, so that they can take turns. */
  treeA: number;
  treeB: number;
  partyA: number;
  partyB: number;
  /** Inside the globe. */
  homes: number;
  gold: number;
  colors: number;
  star: number;
  fairA: number;
  fairB: number;
}

export const DARK: Lights = {
  room: 0,
  fire: 0,
  candles: 0,
  treeA: 0,
  treeB: 0,
  partyA: 0,
  partyB: 0,
  homes: 0,
  gold: 0,
  colors: 0,
  star: 0,
  fairA: 0,
  fairB: 0,
};

export const SWITCHES = Object.keys(DARK) as (keyof Lights)[];
