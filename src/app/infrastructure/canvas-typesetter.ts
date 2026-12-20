import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Ink } from '../domain/lettering';
import { Typesetter } from '../ports/typesetter';

const WIDTH = 900;
const HEIGHT = 380;
const FONT = '800 100px "Bodoni Moda Variable"';

@Injectable()
export class CanvasTypesetter extends Typesetter {
  private readonly document = inject(DOCUMENT);

  async set(lines: readonly string[]): Promise<Ink> {
    // A canvas does not wait for the fonts of the page.
    await this.document.fonts.load(FONT);
    const canvas = this.document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const pen = canvas.getContext('2d', { willReadFrequently: true })!;
    pen.font = FONT;
    const widest = Math.max(1, ...lines.map((line) => pen.measureText(line).width)) / 100;
    const size = Math.min(lines.length > 1 ? 205 : 270, (WIDTH * 0.97) / widest);
    pen.font = FONT.replace('100', String(Math.round(size)));
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    lines.forEach((line, i) => {
      const y = HEIGHT / 2 + (i - (lines.length - 1) / 2) * size * 0.92;
      pen.fillText(line, WIDTH / 2, y);
    });
    const { data } = pen.getImageData(0, 0, WIDTH, HEIGHT);
    return {
      width: WIDTH,
      height: HEIGHT,
      ink: Uint8ClampedArray.from({ length: WIDTH * HEIGHT }, (_, i) => data[i * 4 + 3]),
    };
  }
}
