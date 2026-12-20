import { DARK, Lights } from './lights';

/** One step of the dial. */
export interface Level {
  name: string;
  remark: string;
  lights: Lights;
  /** How much the lamps fade when it is the turn of the others, from 0 to 1. */
  blink: number;
  /** Flakes that start to fall each second. */
  snow: number;
  gilded: boolean;
  /** Turns per second of the train and of the big wheel. */
  rides: number;
  flying: boolean;
  /** Fireworks for each beat of the music. */
  fireworks: number;
}

const QUIET: Level = {
  name: 'Discreto',
  remark: 'Só velas e lareira. Sua avó aprova.',
  lights: { ...DARK, room: 1, fire: 1, candles: 1, homes: 0.85 },
  blink: 0,
  snow: 60,
  gilded: false,
  rides: 0,
  flying: false,
  fireworks: 0,
};

const PRETTY: Level = {
  ...QUIET,
  name: 'Bonito',
  remark: 'A árvore acendeu. Já rende uma foto.',
  lights: { ...QUIET.lights, treeA: 0.85, treeB: 0.6, homes: 1, gold: 1, star: 1 },
  blink: 0.12,
  snow: 110,
};

const NEAT: Level = {
  ...PRETTY,
  name: 'Caprichado',
  remark: 'Com trem e roda-gigante. O vizinho reparou.',
  lights: { ...PRETTY.lights, treeA: 1, treeB: 1, colors: 1, fairA: 1, fairB: 1 },
  blink: 0.4,
  snow: 170,
  rides: 1,
};

const OVER_THE_TOP: Level = {
  ...NEAT,
  name: 'Exagerado',
  remark: 'Trenó, balões e pisca-pisca na sala inteira.',
  lights: { ...NEAT.lights, partyA: 1, partyB: 1, star: 1.2 },
  blink: 0.62,
  snow: 260,
  rides: 1.5,
  flying: true,
};

const FROM_SPACE: Level = {
  ...OVER_THE_TOP,
  name: 'Visto do espaço',
  remark: 'Fogos e neve dourada. Os astronautas mandaram um abraço.',
  lights: {
    room: 0.8,
    fire: 1.2,
    candles: 1.1,
    treeA: 1.25,
    treeB: 1.25,
    partyA: 1.3,
    partyB: 1.3,
    homes: 1.1,
    gold: 1.25,
    colors: 1.25,
    star: 1.6,
    fairA: 1.35,
    fairB: 1.35,
  },
  blink: 0.8,
  snow: 420,
  gilded: true,
  rides: 2.4,
  fireworks: 0.5,
};

export const LEVELS: readonly Level[] = [QUIET, PRETTY, NEAT, OVER_THE_TOP, FROM_SPACE];
export const USUAL_LEVEL = 3;
