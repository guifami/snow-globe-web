import { Scene, Theater } from '../app/ports/theater';

/** Three.js only comes after the words are already on the screen. */
export class LazyTheater extends Theater {
  async open(canvas: HTMLCanvasElement, progress: (done: number) => void): Promise<Scene> {
    const { GlobeTheater } = await import('./globe-theater');
    return new GlobeTheater().open(canvas, progress);
  }
}
