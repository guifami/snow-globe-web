import { between, loadedDice } from './dice';

describe('dice', () => {
  it('rolls the same sequence for the same seed', () => {
    const [one, other] = [loadedDice(7), loadedDice(7)];
    const rolls = Array.from({ length: 50 }, one);
    expect(Array.from({ length: 50 }, other)).toEqual(rolls);
    expect(new Set(rolls).size).toBe(50);
    expect(rolls.every((roll) => roll >= 0 && roll < 1)).toBe(true);
  });

  it('puts the roll between two values', () => {
    expect(between(() => 0.25, 2, 6)).toBe(3);
  });
});
