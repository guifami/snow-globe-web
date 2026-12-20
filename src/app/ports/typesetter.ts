import { Ink } from '../domain/lettering';

/** Who turns a text into ink, so that the snow can copy it. */
export abstract class Typesetter {
  abstract set(lines: readonly string[]): Promise<Ink>;
}
