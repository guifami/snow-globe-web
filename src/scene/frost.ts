// Ice ferns, as they grow on a cold window: each crystal pushes branches at sixty degrees.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { loadedDice } from '../app/domain/dice';

const SIZE = 1024;

export function iceFerns(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const pen = canvas.getContext('2d')!;
  const roll = loadedDice(25);
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, SIZE, SIZE);
  pen.lineCap = 'round';
  pen.globalCompositeOperation = 'lighter';

  const fern = (x: number, y: number, way: number, length: number, depth: number): void => {
    const steps = Math.max(3, Math.round(length / 9));
    let bend = way;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      bend += (roll() - 0.5) * 0.09;
      const nx = x + Math.cos(bend) * (length / steps);
      const ny = y + Math.sin(bend) * (length / steps);
      pen.strokeStyle = `rgba(255,255,255,${(0.34 - depth * 0.07) * (1 - t * 0.6)})`;
      pen.lineWidth = Math.max(0.5, (3.4 - depth * 1.05) * (1 - t * 0.75));
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(nx, ny);
      pen.stroke();
      if (depth < 3 && i > 0) {
        const child = length * (0.42 - depth * 0.06) * (1 - t) * (0.6 + roll() * 0.5);
        if (child > 7)
          for (const side of [1, -1])
            fern(nx, ny, bend + side * (Math.PI / 3 + (roll() - 0.5) * 0.12), child, depth + 1);
      }
      x = nx;
      y = ny;
    }
  };

  for (let i = 0; i < 74; i++) {
    const a = roll() * Math.PI * 2;
    const out = (0.3 + 0.72 * Math.sqrt(roll())) * (SIZE / 2);
    const x = SIZE / 2 + Math.cos(a) * out;
    const y = SIZE / 2 + Math.sin(a) * out;
    fern(x, y, a + Math.PI + (roll() - 0.5) * 1.6, 110 + roll() * 190, 0);
  }
  // Frozen dust between the ferns.
  for (let i = 0; i < 9000; i++) {
    pen.fillStyle = `rgba(255,255,255,${roll() * 0.3})`;
    pen.fillRect(roll() * SIZE, roll() * SIZE, 1 + roll() * 1.6, 1 + roll() * 1.6);
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  return texture;
}
