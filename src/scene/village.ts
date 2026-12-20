// The miniatures: the light was measured point by point in the studio, and here it is switched on and off.
import {
  BufferGeometry,
  Euler,
  Matrix4,
  Mesh,
  Object3D,
  Quaternion,
  RawShaderMaterial,
  Scene,
  Vector3,
} from 'three';
import { Lights } from '../app/domain/lights';
import { Rides } from '../app/ports/theater';
import { AROUND, BEND } from './glsl';
import { Model, Spots } from './models';
import { material, Uniforms } from './screen';

const PAINT_VERTEX = /* glsl */ `
uniform mat4 modelMatrix;
uniform mat4 view;
uniform mat3 turn;
uniform vec3 heart;
uniform vec3 eye;
uniform float range;
uniform float loose;
uniform float lamps[9];
uniform vec4 brightest;
uniform vec3 warmth;
in vec4 place;
in vec4 facing;
in vec4 paint;
in vec4 warm;
in vec4 party;
out vec3 color;
out vec3 light;
out float sky;
out vec3 normal;
out vec3 sight;
out vec3 local;
out float gloss;
flat out float lamp;
${BEND}
vec3 cube(vec3 x) { return x * x * x; }
void main() {
  local = (modelMatrix * vec4(place.xyz * range / 32767.0, 1.0)).xyz;
  vec3 facingIn = normalize(mat3(modelMatrix) * facing.xyz);
  vec3 p = turn * local;
  normal = turn * facingIn;
  float kind = floor(place.w / 256.0);
  gloss = (place.w - kind * 256.0) / 255.0;
  color = paint.rgb * paint.rgb;
  sky = paint.a * paint.a * paint.a * brightest.w;
  vec3 pine = cube(warm.rgb) * brightest.y;
  vec3 fair = cube(party.rgb) * brightest.z;
  float homes = warm.a * warm.a * warm.a * brightest.x;
  if (loose > 0.5) {
    // What moves was not measured in its place: it gets the light of the tree from where it is.
    vec3 to = vec3(0.0, clamp(local.y, -0.1, 0.22), 0.0) - local;
    float near = 0.05 / (0.02 + dot(to, to));
    pine = vec3(1.0, 0.72, 0.5) * near * max(0.0, dot(facingIn, normalize(to)) * 0.6 + 0.4);
    fair = vec3(0.25, 0.22, 0.2);
    homes = 1.1 * smoothstep(0.1, -0.3, local.y) * (0.6 - 0.4 * facingIn.y);
  }
  float strings = 0.5 * (lamps[3] + lamps[4]);
  light = homes * lamps[1] * warmth + pine * mix(strings, lamps[5], 0.12) + fair * 0.5 * (lamps[6] + lamps[7]);
  lamp = -1.0;
  if (kind > 0.5) {
    lamp = lamps[int(kind)];
    light = vec3(0.0);
  }
  vec3 onGlass = bend(p, eye);
  sight = normalize(p - onGlass);
  gl_Position = seen(p, onGlass, heart, view);
}
`;

const PAINT_FRAGMENT = /* glsl */ `
uniform vec3 flash;
uniform vec3 foot;
uniform float time;
in vec3 color;
in vec3 light;
in float sky;
in vec3 normal;
in vec3 sight;
in vec3 local;
in float gloss;
flat in float lamp;
out vec4 result;
${AROUND}
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
void main() {
  vec3 n = normalize(normal);
  if (lamp >= 0.0) {
    float face = max(0.0, -dot(n, sight));
    result = vec4(color * (0.35 + 9.0 * lamp * (0.45 + 0.55 * face)), 1.0);
    return;
  }
  vec3 ambient = lookAround(n, 6.5) * 2.1 + flash * (0.5 + 0.5 * n.y) + foot * max(0.0, 0.15 - n.y);
  vec3 arriving = light + sky * ambient;
  vec3 c = color * arriving;
  // Enamel and gold reflect the room and the lamps of the village.
  vec3 mirror = reflect(sight, n);
  float rim = pow(1.0 - max(0.0, -dot(n, sight)), 5.0);
  vec3 metal = mix(vec3(0.05), color, 0.35 * step(0.95, gloss));
  vec3 shine = lookAround(mirror, mix(6.0, 2.0, gloss)) * 2.0 + light * 0.9;
  c += shine * (metal + (1.0 - metal) * rim * 0.5) * gloss * min(1.0, sky * 1.4);
  // Crystals of the snow that catch a lamp for an instant.
  float white = smoothstep(0.62, 0.85, min(color.r, color.g)) * smoothstep(0.3, 0.8, n.y);
  if (white > 0.0) {
    vec2 cell = floor(local.xz * 620.0);
    float h = hash(cell);
    float glint = step(0.972, h) * pow(0.5 + 0.5 * sin(time * (0.5 + h) + h * 900.0 + dot(sight.xz, vec2(60.0)) + local.x * 40.0), 24.0);
    c += white * glint * arriving * 5.0;
  }
  result = vec4(c, 1.0);
}
`;

/** From the lamps of the model to the switches of the page. The order is the one of the studio. */
const lampsOf = (l: Lights) => [
  0,
  l.homes,
  l.homes * 1.5,
  l.gold,
  l.colors,
  l.star * 0.7,
  l.fairA,
  l.fairB,
  l.homes,
];

const WAGONS = ['wagonGifts', 'wagonPeople', 'wagonGifts', 'wagonPeople', 'wagonGifts'];
const CABINS = ['cabinRed', 'cabinGreen', 'cabinGold'];
const FULL = Math.PI * 2;

export class Village {
  readonly uniforms: Uniforms;
  private readonly still: Mesh;
  private readonly spots: Spots;
  private readonly rides: Record<string, Mesh[]> = {};
  private readonly scratch = {
    at: new Vector3(),
    turn: new Quaternion(),
    euler: new Euler(),
    size: new Vector3(1, 1, 1),
  };

  constructor(
    scene: Scene,
    village: Model,
    private readonly movers: Model,
    shared: Uniforms,
  ) {
    const { header } = village;
    const { homes, pine, fair, sky } = header.brightest;
    this.spots = header.spots!;
    this.uniforms = {
      ...shared,
      range: { value: header.range },
      brightest: { value: [homes, pine, fair, sky] },
      warmth: { value: new Vector3(1.59, 0.8, 0.22) },
      lamps: { value: lampsOf({} as Lights) },
      flash: { value: new Vector3() },
      // The lamps and the gold of the base, from below.
      foot: { value: new Vector3() },
    };
    const paint = (loose: number): RawShaderMaterial =>
      material(PAINT_VERTEX, PAINT_FRAGMENT, { ...this.uniforms, loose: { value: loose } });
    this.still = new Mesh(village.geometry, paint(0));
    const loose = paint(1);
    const add = (name: string) => {
      const mesh = new Mesh(this.part(name), loose);
      (this.rides[name] ??= []).push(mesh);
      return mesh;
    };
    const all: Object3D[] = [
      this.still,
      ...[
        'engine',
        ...WAGONS,
        'wheel',
        'sleigh',
        'deerFirst',
        'skaters',
        'balloonRed',
        'balloonGreen',
      ].map(add),
    ];
    for (let i = 0; i < 12; i++) all.push(add(CABINS[i % 3]));
    for (let i = 0; i < 8; i++) all.push(add('deer'));
    for (const object of all) {
      object.frustumCulled = false;
      object.matrixAutoUpdate = object.matrixWorldAutoUpdate = false;
      scene.add(object);
    }
  }

  private part(name: string): BufferGeometry {
    const geometry = new BufferGeometry();
    const whole = this.movers.geometry;
    for (const [key, attribute] of Object.entries(whole.attributes))
      geometry.setAttribute(key, attribute);
    geometry.setIndex(whole.index);
    geometry.setDrawRange(...this.movers.header.names![name]);
    return geometry;
  }

  light(lights: Lights, flash: number): void {
    this.uniforms['lamps'].value = lampsOf(lights);
    (this.uniforms['flash'].value as Vector3).set(1, 0.85, 0.7).multiplyScalar(flash * 1.6);
    (this.uniforms['foot'].value as Vector3)
      .set(0.5, 0.31, 0.15)
      .multiplyScalar(0.12 + 0.5 * (lights.fairA + lights.fairB));
  }

  move({ train, wheel, sleigh, skaters, flying }: Rides, time: number): void {
    const { rail, pond, wheel: stand } = this.spots;
    const ride = (mesh: Mesh, turns: number) => {
      const a = -turns * FULL;
      this.put(
        mesh,
        Math.cos(a) * rail.radius,
        rail.y,
        Math.sin(a) * rail.radius,
        0,
        Math.PI - a,
        0,
      );
    };
    ride(this.rides['engine'][0], train);
    const queue = { wagonGifts: 0, wagonPeople: 0 } as Record<string, number>;
    WAGONS.forEach((name, i) =>
      ride(this.rides[name][queue[name]++], train - (8.4 + i * 7.3) / 360),
    );

    const axle = new Matrix4().makeRotationY(stand.turn).setPosition(...stand.at);
    const spin = wheel * FULL;
    this.rides['wheel'][0].matrixWorld.copy(axle).multiply(new Matrix4().makeRotationZ(spin));
    for (let i = 0; i < 12; i++) {
      const a = spin + ((i + 0.5) / 12) * FULL;
      const mesh = this.rides[CABINS[i % 3]][Math.floor(i / 3)];
      const hang = new Matrix4().makeTranslation(
        Math.cos(a) * stand.radius,
        Math.sin(a) * stand.radius,
        0,
      );
      hang.multiply(new Matrix4().makeRotationZ(0.12 * Math.sin(time * 1.3 + i)));
      mesh.matrixWorld.copy(axle).multiply(hang);
    }

    const dance = skaters * FULL;
    const [px, py, pz] = pond.at;
    const r = pond.radius * 0.52;
    this.put(
      this.rides['skaters'][0],
      px + Math.cos(dance) * r,
      py,
      pz + Math.sin(dance) * r,
      0,
      dance * 2.4,
      0.1 * Math.sin(dance * 3),
    );

    const fly = (mesh: Mesh, behind: number, side: number) => {
      const turns = sleigh - behind;
      const a = turns * FULL;
      const wave = a * 2 + 0.6;
      const out = 0.405 + side;
      const y = 0.17 + 0.055 * Math.sin(wave) + 0.34 * (1 - flying);
      this.put(
        mesh,
        Math.cos(a) * out,
        y,
        Math.sin(a) * out,
        -0.22 * Math.cos(wave),
        -a,
        -0.12,
        flying,
      );
    };
    fly(this.rides['sleigh'][0], 0.2, 0);
    for (let i = 0; i < 8; i++)
      fly(this.rides['deer'][i], 0.176 - Math.floor(i / 2) * 0.0165, (i % 2 ? 1 : -1) * 0.0135);
    fly(this.rides['deerFirst'][0], 0.11, 0);

    const float = (name: string, x: number, y: number, z: number, size: number, beat: number) =>
      this.put(
        this.rides[name][0],
        x,
        y - 0.5 * (1 - flying) + 0.014 * Math.sin(time * 0.7 + beat),
        z,
        0.05 * Math.sin(time * 0.9 + beat),
        time * 0.15 + beat,
        0.05 * Math.sin(time * 0.8 + beat),
        size * Math.min(1, flying * 3),
      );
    float('balloonRed', 0.33, 0.15, 0.2, 1.3, 0);
    float('balloonGreen', -0.37, 0.2, -0.08, 1.2, 2);
  }

  private put(
    mesh: Mesh,
    x: number,
    y: number,
    z: number,
    pitch: number,
    yaw: number,
    roll: number,
    size = 1,
  ): void {
    const { at, turn, euler, size: scale } = this.scratch;
    mesh.visible = size > 0.01;
    mesh.matrixWorld.compose(
      at.set(x, y, z),
      turn.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ')),
      scale.setScalar(size),
    );
  }
}
