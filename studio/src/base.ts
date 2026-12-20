// The turned base: red lacquer, gold mouldings, a ring of lamps and the brass plate that gets the name.
import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Matrix4,
  MeshPhysicalMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three/webgpu';
import { GLOBE, PLATE } from '../../src/scene/measures';
import { copies, group, lathe, matrix, merge, solid } from './kit';
import { lamp, PAINT } from './paint';

const LACQUER = new MeshPhysicalMaterial({
  color: '#6f0410',
  roughness: 0.34,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
});
const ENGRAVED = new MeshPhysicalMaterial({ color: '#f2cb84', metalness: 1, roughness: 0.46 });

const ring = (radius: number, thick: number, y: number) =>
  new TorusGeometry(radius, thick, 20, 180).rotateX(Math.PI / 2).translate(0, y, 0);

/** Bends a flat thing around the base. */
function wrap(geometry: BufferGeometry, radius: number): BufferGeometry {
  const at = geometry.attributes['position'];
  const p = new Vector3();
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i);
    const angle = p.x / radius;
    const r = radius + p.z;
    at.setXYZ(i, Math.sin(angle) * r, p.y, Math.cos(angle) * r);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function plate(
  width: number,
  height: number,
  corner: number,
  depth: number,
  bevel: number,
): BufferGeometry {
  const shape = new Shape();
  const w = width / 2;
  const h = height / 2;
  // Scooped corners, as in old frames.
  const steps = 24;
  shape.moveTo(-w + corner, -h);
  for (let i = 1; i <= steps; i++)
    shape.lineTo(-w + corner + ((width - corner * 2) * i) / steps, -h);
  shape.absarc(w, -h, corner, Math.PI, Math.PI / 2, true);
  shape.lineTo(w, h - corner);
  shape.absarc(w, h, corner, -Math.PI / 2, -Math.PI, true);
  for (let i = 1; i <= steps; i++) shape.lineTo(w - corner - ((width - corner * 2) * i) / steps, h);
  shape.absarc(-w, h, corner, 0, -Math.PI / 2, true);
  shape.lineTo(-w, -h + corner);
  shape.absarc(-w, -h, corner, Math.PI / 2, 0, true);
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 12,
  });
  return geometry;
}

/** The front of the plate is cut in narrow strips, so that it bends smoothly. */
function plateFace(width: number, height: number): BufferGeometry {
  const { radius } = PLATE;
  return new CylinderGeometry(
    radius,
    radius,
    height,
    64,
    1,
    true,
    -width / 2 / radius,
    width / radius,
  );
}

export function base(): Group {
  const body = lathe(GLOBE.profile, 180);
  const gold = merge([
    ring(0.707, 0.0115, 0.068),
    ring(0.633, 0.016, 0.416),
    ring(0.574, 0.011, 0.498),
    ring(0.552, 0.009, 0.531),
    ring(0.715, 0.007, 0.018),
  ]);
  const beads: Matrix4[] = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    beads.push(matrix([Math.cos(a) * 0.604, 0.4565, Math.sin(a) * 0.604], [0, 0, 0], 0.0118));
  }
  const sockets: Matrix4[] = [];
  const bulbs: Matrix4[][] = [[], []];
  for (let i = 0; i < 40; i++) {
    const a = ((i + 0.5) / 40) * Math.PI * 2;
    sockets.push(
      matrix([Math.cos(a) * 0.69, 0.108, Math.sin(a) * 0.69], [0, -a, -Math.PI / 2 + 0.2]),
    );
    bulbs[i % 2].push(matrix([Math.cos(a) * 0.712, 0.113, Math.sin(a) * 0.712], [0, 0, 0], 0.0165));
  }
  const { width, height, y, radius } = PLATE;
  const back = wrap(
    plate(width + 0.05, height + 0.04, 0.03, 0.006, 0.005),
    radius - 0.02,
  ).translate(0, y, 0);
  const screws = [-1, 1].map((s) => {
    const a = (s * (width / 2 - 0.022)) / radius;
    return new SphereGeometry(0.0085, 16, 10)
      .scale(1, 1, 0.5)
      .rotateY(a)
      .translate(Math.sin(a) * (radius + 0.001), y, Math.cos(a) * (radius + 0.001));
  });
  return group(
    solid(body, LACQUER),
    solid(merge([gold, back, ...screws]), PAINT.gold),
    copies(new SphereGeometry(1, 18, 12), PAINT.gold, beads),
    copies(new CylinderGeometry(0.0145, 0.0165, 0.03, 18), PAINT.gold, sockets),
    copies(new SphereGeometry(1, 16, 12), lamp('fair', '#ffbe68', 10), bulbs[0]),
    copies(new SphereGeometry(1, 16, 12), lamp('fair', '#ffbe68', 10), bulbs[1]),
    solid(plateFace(width, height).translate(0, y, 0), ENGRAVED),
  );
}
