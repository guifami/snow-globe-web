import { Scene } from 'three/webgpu';
import { FRAMES } from '../../src/scene/measures';
import { StudioCamera } from './camera';
import { develop, save, zipped } from './lab';
import { photos } from './photos';
import { bakeMovers, bakeVillage, pack } from './village/bake';
import { globe } from './double';
import { spots } from './village/village';
import { Circuit, CIRCUITS, switchOn } from './paint';
import { room } from './room';
import { table } from './table';
import { Tracer } from './tracer';

const option = new URLSearchParams(location.search);
const number = (name: string, usual: number) => Number(option.get(name) ?? usual);
const log = (text: string) => fetch('/log', { method: 'POST', body: text });
const since = performance.now();
const clock = () => `${((performance.now() - since) / 1000).toFixed(0)} s`;

/** A quick look at the whole scene, for the person who is arranging it. */
async function proof(): Promise<void> {
  const frame = option.has('close')
    ? { aspect: 1, angle: 13.5, across: 0.5, down: 0.46 }
    : FRAMES[(option.get('frame') as 'wide' | 'tall') ?? 'wide'];
  const on = (option.get('on')?.split(',') as Circuit[]) ?? [
    'room',
    'fire',
    'candles',
    'treeA',
    'treeB',
  ];
  const height = number('height', 720);
  const width = Math.round(height * frame.aspect);
  const scene = new Scene();
  scene.add(table(), room(), globe(option.get('rides') !== 'no'));
  switchOn(on);
  await log(`scene ready, ${clock()}`);
  const tracer = await Tracer.open();
  const picture = await tracer.shoot(
    scene,
    new StudioCamera(frame, option.get('ghost') !== 'no'),
    width,
    height,
    number('samples', 64),
  );
  await log(`${width}x${height}, ${clock()}`);
  await save(
    `studio/out/${option.get('name') ?? 'proof'}.png`,
    await develop(picture, number('exposure', 1)),
  );
}

async function models(): Promise<void> {
  const tracer = await Tracer.open();
  const samples = number('samples', 1024);
  await save(
    'public/models/village.bin',
    await zipped(pack(await bakeVillage(tracer, samples, log), { spots: spots() })),
  );
  const { lit, names } = await bakeMovers(tracer, samples / 2);
  await save('public/models/movers.bin', await zipped(pack(lit, { names })));
  await log(`models ready, ${clock()}`);
}

const jobs: Record<string, () => Promise<void>> = {
  proof,
  models,
  photos: async () =>
    photos(await Tracer.open(), {
      samples: number('samples', 112),
      scale: number('scale', 1),
      only: option.get('only')?.split(',') ?? [],
      log: (text) => log(`${text}, ${clock()}`),
    }),
};

try {
  await jobs[option.get('job') ?? 'proof']();
  await fetch('/done', { method: 'POST' });
} catch (error) {
  await fetch('/done', { method: 'POST', body: String((error as Error)?.stack ?? error) });
}
export { CIRCUITS };
