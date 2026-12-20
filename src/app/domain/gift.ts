import { LEVELS, USUAL_LEVEL } from './exaggeration';
import { TUNES } from './tunes';

export const NAME_LIMIT = 22;
export const MESSAGE_LIMIT = 180;
/** What the plate says while there is no name. */
export const NOBODY = 'Feliz Natal';

/** A globe for someone. All of it fits in a link. */
export interface Gift {
  to: string;
  from: string;
  message: string;
  level: number;
  tune: number;
}

export const EMPTY: Gift = { to: '', from: '', message: '', level: USUAL_LEVEL, tune: 0 };

const MARK = 'para=';

const tidy = (text: unknown, limit: number) =>
  typeof text === 'string' ? [...text.replace(/\s+/g, ' ').trim()].slice(0, limit).join('') : '';

const step = (value: unknown, length: number, usual: number) =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < length
    ? (value as number)
    : usual;

/**
 * The part of the link after the `#`. Browsers do not send it to the server, so only who has the
 * link can read the message.
 */
export function wrap({ to, from, message, level, tune }: Gift): string {
  const text = JSON.stringify([
    tidy(to, NAME_LIMIT),
    tidy(from, NAME_LIMIT),
    tidy(message, MESSAGE_LIMIT),
    level,
    tune,
  ]);
  const bytes = String.fromCharCode(...new TextEncoder().encode(text));
  return MARK + btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Opens what `wrap` closed. Anything else, or a broken link, gives null. */
export function unwrap(hash: string): Gift | null {
  const text = hash.replace(/^#/, '');
  if (!text.startsWith(MARK)) return null;
  try {
    const bytes = atob(text.slice(MARK.length).replace(/-/g, '+').replace(/_/g, '/'));
    const [to, from, message, level, tune] = JSON.parse(
      new TextDecoder().decode(Uint8Array.from(bytes, (letter) => letter.charCodeAt(0))),
    );
    return {
      to: tidy(to, NAME_LIMIT),
      from: tidy(from, NAME_LIMIT),
      message: tidy(message, MESSAGE_LIMIT),
      level: step(level, LEVELS.length, USUAL_LEVEL),
      tune: step(tune, TUNES.length, 0),
    };
  } catch {
    return null;
  }
}
