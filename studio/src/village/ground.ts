// The snow: a hill in the middle, a street that goes up to the tree and a flat ring for the train.
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three/webgpu';
import { Clay } from './clay';

/** Inside of the glass. */
export const WATER = 0.632;
export const RAIL = 0.502;
const FLAT = -0.315;

const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const POND = { x: -0.16, z: 0.405, r: 0.075 };

/** Distance to the street that climbs from the front to the tree. */
function street(x: number, z: number): number {
  const along = Math.min(1, Math.max(0, (z - 0.2) / 0.26));
  const middle = 0.05 * Math.sin(along * 3.1) + 0.015;
  return z > 0.16 && z < 0.475 ? Math.abs(x - middle) : 1;
}

export function ground(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const hill = 0.15 * (1 - ease(0.1, 0.44, r));
  const bumps =
    (Math.sin(x * 31 + z * 11) * Math.sin(z * 27 - x * 9) * 0.006 +
      Math.sin(x * 73) * Math.sin(z * 67) * 0.002) *
    (1 - ease(0.42, 0.47, r));
  const drift = 0.012 * ease(0.535, 0.56, r) * (1 + Math.sin(Math.atan2(z, x) * 9) * 0.5);
  const ice = 1 - ease(POND.r * 0.92, POND.r * 1.35, Math.hypot(x - POND.x, z - POND.z));
  const path = 0.006 * (1 - ease(0.022, 0.034, street(x, z)));
  const free = FLAT + hill + bumps + drift - path;
  return free * (1 - ice) + (FLAT + 0.012) * ice;
}

export function snowField(): Clay {
  const turns = 288;
  const rings = 104;
  const positions: number[] = [];
  const faces: number[] = [];
  const edge = Math.sqrt(WATER ** 2 - (FLAT + 0.012) ** 2);
  const bowl = 16;
  for (let i = 0; i <= rings + bowl; i++) {
    for (let j = 0; j <= turns; j++) {
      const a = (j / turns) * Math.PI * 2;
      if (i <= rings) {
        const r = edge * (i / rings) ** 0.8 + 0.0001;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        positions.push(x, ground(x, z), z);
      } else {
        // Under the snow line, the white goes down against the glass.
        const y = FLAT - ((i - rings) / bowl) * 0.23;
        const r = Math.sqrt(WATER ** 2 - y * y);
        positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      }
      if (i < rings + bowl && j < turns) {
        const p = i * (turns + 1) + j;
        faces.push(p, p + 1, p + turns + 1, p + 1, p + turns + 2, p + turns + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const snow = new Color('#eef3fa');
  const packed = new Color('#b9a793');
  const ice = new Color('#7fb0cf');
  const mix = new Color();
  return new Clay().add(geometry, {
    color: (p: Vector3) => {
      const path =
        (1 - ease(0.02, 0.032, street(p.x, p.z))) *
        (0.65 + 0.35 * Math.sin(p.x * 260) * Math.sin(p.z * 210));
      const pond = 1 - ease(POND.r * 0.9, POND.r * 1.02, Math.hypot(p.x - POND.x, p.z - POND.z));
      return mix
        .copy(snow)
        .lerp(packed, p.y > FLAT - 0.01 ? path * 0.75 : 0)
        .lerp(ice, p.y > FLAT - 0.01 ? pond : 0);
    },
    gloss: 0.3,
  });
}
