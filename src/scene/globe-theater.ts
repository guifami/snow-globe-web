import { Scene, Theater } from '../app/ports/theater';
import { GlobeScene } from './globe-scene';
import { Lens } from './lens';
import { readModel } from './models';
import { openAlbum, PAGES } from './photos';
import { SCRIPT } from './plaque';

export class GlobeTheater extends Theater {
  async open(canvas: HTMLCanvasElement, progress: (done: number) => void): Promise<Scene> {
    if (
      !document.createElement('canvas').getContext('webgl2')?.getExtension('EXT_color_buffer_float')
    ) {
      throw new Error('This browser cannot draw the globe');
    }
    const { width, height } = canvas.getBoundingClientRect();
    const lens = Lens.for(width, height);
    const total = PAGES + 3;
    let done = 0;
    const step = () => progress(++done / total);
    const [album, village, movers] = await Promise.all([
      openAlbum(lens.kind, step),
      readModel('models/village.bin').then((model) => (step(), model)),
      readModel('models/movers.bin').then((model) => (step(), model)),
      // A canvas does not wait for the fonts of the page.
      document.fonts.load(`80px ${SCRIPT}`).then(step, step),
    ]);
    return new GlobeScene(canvas, lens, album, village, movers);
  }
}
