// The text of the brass plate, drawn as a map of how deep the burin went.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { PLATE } from './measures';

const WIDTH = 1536;
const HEIGHT = Math.round((WIDTH * PLATE.height) / PLATE.width);
export const SCRIPT = '"Pinyon Script"';
const ROMAN = '"Bodoni Moda Variable"';

export class Plaque {
  readonly texture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.pen = canvas.getContext('2d')!;
    this.texture = new CanvasTexture(canvas);
    this.texture.minFilter = LinearMipmapLinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.anisotropy = 4;
  }

  engrave(text: string, below: string): void {
    const { pen } = this;
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    pen.strokeStyle = pen.fillStyle = '#fff';
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';

    // A double line around it, with scooped corners like the plate.
    for (const [inset, thick] of [
      [22, 4],
      [32, 1.8],
    ]) {
      pen.lineWidth = thick;
      const corner = 34;
      const [l, t, r, b] = [inset, inset, WIDTH - inset, HEIGHT - inset];
      pen.beginPath();
      pen.arc(l, t, corner, Math.PI / 2, 0, true);
      pen.arc(r, t, corner, Math.PI, Math.PI / 2, true);
      pen.arc(r, b, corner, -Math.PI / 2, Math.PI, true);
      pen.arc(l, b, corner, 0, -Math.PI / 2, true);
      pen.closePath();
      pen.stroke();
    }

    let size = 258;
    const room = WIDTH * 0.8;
    pen.font = `${size}px ${SCRIPT}`;
    const { width } = pen.measureText(text);
    if (width > room) size *= room / width;
    pen.font = `${size}px ${SCRIPT}`;
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(text);
    const middle = HEIGHT * 0.455;
    pen.lineWidth = 2.5;
    pen.fillText(text, WIDTH / 2, middle + (up - down) / 2);
    pen.strokeText(text, WIDTH / 2, middle + (up - down) / 2);

    pen.font = `600 38px ${ROMAN}`;
    pen.letterSpacing = '9px';
    const y = HEIGHT - 62;
    pen.fillText(below.toUpperCase(), WIDTH / 2, y);
    const half = pen.measureText(below.toUpperCase()).width / 2 + 34;
    pen.letterSpacing = '0px';
    for (const side of [-1, 1]) {
      const start = WIDTH / 2 + side * half;
      pen.beginPath();
      pen.moveTo(start, y - 18);
      pen.quadraticCurveTo(start + side * 75, y - 12, start + side * 150, y - 14);
      pen.quadraticCurveTo(start + side * 75, y - 15, start, y - 8);
      pen.fill();
      pen.beginPath();
      pen.arc(start + side * 166, y - 14, 5, 0, 7);
      pen.fill();
    }
    this.texture.needsUpdate = true;
  }
}
