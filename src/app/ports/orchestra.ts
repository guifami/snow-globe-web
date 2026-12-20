import { Tune } from '../domain/tunes';

/** Who plays the music box. */
export abstract class Orchestra {
  /** Starts the tune, or changes who plays it when it is already the one playing. */
  abstract play(tune: Tune, level: number): void;
  abstract stop(): void;
  /** Beats for the lamps since the tune started. Null in silence. */
  abstract pulse(): number | null;
  /** The sound of the water after a shake. */
  abstract swirl(force: number): void;
}
