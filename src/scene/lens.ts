// The same lens that took the photos, and which part of the photo the screen shows.
import { Matrix4, PerspectiveCamera, Vector2, Vector3 } from 'three';
import { FRAMES, GLOBE, LENS } from './measures';

export type Kind = 'wide' | 'tall';

/** A part of the photo. From 0 to 1, with y going down. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const limit = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export class Lens {
  readonly eye = new Vector3(...LENS.eye);
  readonly aspect: number;
  /** From the world to the whole photo, with x and y from -1 to 1. */
  readonly toPhoto = new Matrix4();

  constructor(readonly kind: Kind) {
    const frame = FRAMES[kind];
    this.aspect = frame.aspect;
    const camera = new PerspectiveCamera(frame.angle, frame.aspect, 0.1, 200);
    camera.position.copy(this.eye);
    camera.lookAt(new Vector3(...LENS.aim));
    const w = 1000 * frame.aspect;
    camera.setViewOffset(w, 1000, (0.5 - frame.across) * w, (0.5 - frame.down) * 1000, w, 1000);
    camera.updateMatrixWorld();
    this.toPhoto.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  }

  static for(width: number, height: number): Lens {
    return new Lens(width >= height ? 'wide' : 'tall');
  }

  /** The part of the photo that covers a screen of this shape without hiding the globe. */
  cover(width: number, height: number): Rect {
    const { across, down } = FRAMES[this.kind];
    const shape = width / height;
    if (shape >= this.aspect) {
      const h = this.aspect / shape;
      const y = this.kind === 'wide' ? 0.63 - h * 0.54 : down - h * 0.42;
      return { x: 0, y: limit(y, 0, 1 - h), w: 1, h };
    }
    const w = shape / this.aspect;
    const x = this.kind === 'wide' ? across - w * 0.69 : across - w / 2;
    return { x: limit(x, 0, 1 - w), y: 0, w, h: 1 };
  }

  /** A point of the world in the photo. */
  project(point: Vector3): Vector2 {
    const { x, y } = point.clone().applyMatrix4(this.toPhoto);
    return new Vector2(x / 2 + 0.5, 0.5 - y / 2);
  }

  /** From the world to a target that shows only this part of the photo. */
  toPart(rect: Rect): Matrix4 {
    return partOf(rect).multiply(this.toPhoto);
  }

  /** The direction of each corner of a part: left and right below, left and right above. */
  corners({ x, y, w, h }: Rect): Vector3[] {
    const back = this.toPhoto.clone().invert();
    return [
      [x, y + h],
      [x + w, y + h],
      [x, y],
      [x + w, y],
    ].map(([u, v]) =>
      new Vector3(u * 2 - 1, 1 - v * 2, 0.5).applyMatrix4(back).sub(this.eye).multiplyScalar(0.1),
    );
  }

  /** The smallest part where the whole glass fits. */
  around(center: Vector3): Rect {
    const towards = this.eye.clone().sub(center);
    const open = Math.acos(GLOBE.radius / towards.length());
    towards.normalize();
    const side = new Vector3(0, 1, 0).cross(towards).normalize();
    const up = towards.clone().cross(side);
    const low = new Vector2(9, 9);
    const high = new Vector2(-9, -9);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const edge = towards
        .clone()
        .multiplyScalar(Math.cos(open))
        .addScaledVector(side, Math.sin(open) * Math.cos(a))
        .addScaledVector(up, Math.sin(open) * Math.sin(a))
        .multiplyScalar(GLOBE.radius * 1.015)
        .add(center);
      const spot = this.project(edge);
      low.min(spot);
      high.max(spot);
    }
    return { x: low.x, y: low.y, w: high.x - low.x, h: high.y - low.y };
  }
}

/** Takes a part of the photo to the whole target. */
export function partOf({ x, y, w, h }: Rect): Matrix4 {
  const cx = 2 * (x + w / 2) - 1;
  const cy = 1 - 2 * (y + h / 2);
  return new Matrix4().set(1 / w, 0, 0, -cx / w, 0, 1 / h, 0, -cy / h, 0, 0, 1, 0, 0, 0, 0, 1);
}
