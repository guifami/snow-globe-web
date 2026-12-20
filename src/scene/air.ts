// Everything that floats in the water: snow, gold dust and the sparks of the fireworks.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DynamicDrawUsage,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  Scene,
} from 'three';
import { AROUND, BEND } from './glsl';
import { material, Uniforms } from './screen';

const COMMON = /* glsl */ `
uniform mat4 view;
uniform mat3 turn;
uniform vec3 heart;
uniform vec3 eye;
uniform float focal;
${BEND}
`;

const FLAKE_VERTEX = /* glsl */ `
in vec4 flake;
out vec3 color;
out float soft;
${COMMON}
${AROUND}
uniform vec3 village;
uniform vec3 flash;
uniform float gilded;
uniform float glare;
uniform float time;
void main() {
  vec3 p = flake.xyz;
  vec3 onGlass = bend(p, eye);
  gl_Position = seen(p, onGlass, heart, view);
  float size = flake.w * 2.0 * focal * 1.3 / gl_Position.w;
  // Out of focus next to the glass.
  float blur = max(0.0, dot(p, normalize(eye)) - 0.36) * 0.05 * focal / gl_Position.w;
  gl_PointSize = flake.w > 0.0 ? max(1.5, size + blur) : 0.0;
  soft = clamp(size / max(1.5, size + blur), 0.0, 1.0);
  soft *= soft;
  float seed = fract(sin(float(gl_VertexID) * 12.9898) * 43758.5453);
  vec3 to = p - vec3(0.0, -0.02, 0.0);
  vec3 arriving = village * 0.16 / (0.06 + dot(to, to)) + lookAround(vec3(0.0, 1.0, 0.0), 8.0) * 1.2 + flash;
  vec3 paint = mix(vec3(0.95, 0.97, 1.0), seed < 0.75 ? vec3(1.0, 0.66, 0.2) : vec3(1.0, 0.95, 0.9), gilded);
  float glint = 1.0 + (1.2 + 5.0 * gilded) * pow(0.5 + 0.5 * sin(time * (2.0 + 3.0 * seed) + seed * 400.0), 14.0);
  color = paint * (arriving * glint + glare * vec3(1.0, 0.93, 0.8));
}
`;

const FLAKE_FRAGMENT = /* glsl */ `
in vec3 color;
in float soft;
out vec4 result;
void main() {
  vec2 at = gl_PointCoord * 2.0 - 1.0;
  float far = dot(at, at);
  if (far > 1.0) discard;
  float a = smoothstep(1.0, 0.35, far) * soft;
  // A little ball: lighter above.
  result = vec4(color * (0.82 - 0.3 * at.y) * a, a);
}
`;

const SPARK_VERTEX = /* glsl */ `
in vec4 flake;
in vec3 ink;
out vec3 color;
${COMMON}
void main() {
  vec3 onGlass = bend(flake.xyz, eye);
  gl_Position = seen(flake.xyz, onGlass, heart, view);
  gl_PointSize = flake.w > 0.0 ? max(1.5, flake.w * 2.0 * focal / gl_Position.w) : 0.0;
  color = ink;
}
`;

const SPARK_FRAGMENT = /* glsl */ `
in vec3 color;
out vec4 result;
void main() {
  vec2 at = gl_PointCoord * 2.0 - 1.0;
  float near = max(0.0, 1.0 - dot(at, at));
  result = vec4(color * near * near, 0.0);
}
`;

export class Air {
  readonly uniforms: Uniforms;
  private snow: Points | null = null;
  private readonly sparks: Points;

  constructor(
    private readonly scene: Scene,
    shared: Uniforms,
  ) {
    this.uniforms = {
      ...shared,
      village: { value: [0, 0, 0] },
      flash: { value: [0, 0, 0] },
      gilded: { value: 0 },
      glare: { value: 0 },
    };
    const look = material(SPARK_VERTEX, SPARK_FRAGMENT, this.uniforms, {
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
    });
    this.sparks = new Points(new BufferGeometry(), look);
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = 1;
    scene.add(this.sparks);
  }

  update(flakes: Float32Array, sparks: Float32Array): void {
    if (!this.snow) {
      const look = material(FLAKE_VERTEX, FLAKE_FRAGMENT, this.uniforms, {
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
      });
      this.snow = new Points(new BufferGeometry(), look);
      this.snow.frustumCulled = false;
      this.snow.renderOrder = 2;
      this.scene.add(this.snow);
    }
    this.fill(this.snow, 'flake', flakes, 4);
    const count = sparks.length / 7;
    const places = new Float32Array(count * 4);
    const inks = new Float32Array(count * 3);
    let lit = false;
    for (let i = 0; i < count; i++) {
      places.set(sparks.subarray(i * 7, i * 7 + 4), i * 4);
      inks.set(sparks.subarray(i * 7 + 4, i * 7 + 7), i * 3);
      lit ||= sparks[i * 7 + 3] > 0;
    }
    this.sparks.visible = lit;
    if (!lit) return;
    this.fill(this.sparks, 'flake', places, 4);
    this.fill(this.sparks, 'ink', inks, 3);
  }

  private fill({ geometry }: Points, name: string, values: Float32Array, size: number): void {
    const now = geometry.getAttribute(name) as BufferAttribute | undefined;
    if (now?.array.length === values.length) {
      (now.array as Float32Array).set(values);
      now.needsUpdate = true;
      return;
    }
    geometry.setAttribute(
      name,
      new BufferAttribute(values.slice(), size).setUsage(DynamicDrawUsage),
    );
    geometry.setDrawRange(0, values.length / size);
  }
}
