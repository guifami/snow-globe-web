/** Where the chance comes from: from 0 up to 1. The tests load it. */
export type Dice = () => number;

export const between = (roll: Dice, low: number, high: number): number =>
  low + (high - low) * roll();

/** A dice that always rolls the same sequence (mulberry32). */
export function loadedDice(seed: number): Dice {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
