/** Who feels the phone move in the hand. */
export abstract class Motion {
  /** Some phones ask the person first, and only after a tap. Calling it again has no effect. */
  abstract listen(shaken: (force: number, side: number) => void): Promise<void>;
}
