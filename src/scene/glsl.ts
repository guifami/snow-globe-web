// Pieces of shader that more than one material uses.
import { GLOBE } from './measures';

export const PRECISION = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
`;

/** The photos keep the cube root of the light. `count` of them, each with its weight. */
export const develop = (count: number, name = 'light') => /* glsl */ `
uniform sampler2D shots[${count}];
uniform float weight[${count}];
vec3 ${name}(vec2 uv) {
  vec3 sum = vec3(0.0);
  vec3 shot;
  ${Array.from({ length: count }, (_, i) => `shot = texture(shots[${i}], uv).rgb; sum += shot * shot * shot * weight[${i}];`).join('\n  ')}
  return sum;
}
`;

/** What there is around the globe, in any direction. Higher levels are out of focus. */
export const AROUND = /* glsl */ `
uniform sampler2D around;
vec3 lookAround(vec3 dir, float level) {
  vec2 uv = vec2(atan(dir.z, dir.x) / 6.2831853 + 0.5, 1.0 - acos(clamp(dir.y, -1.0, 1.0)) / 3.1415927);
  return textureLod(around, uv, level).rgb;
}
/** The table is too close to look the same from every point, so the ray goes to it first. */
vec3 lookFrom(vec3 at, vec3 dir, float level) {
  if (dir.y < -0.02) {
    vec3 hit = at + dir * ((${(-GLOBE.center).toFixed(4)} - at.y) / dir.y);
    if (dot(hit.xz, hit.xz) < 60.0) dir = normalize(hit);
  }
  return lookAround(dir, level);
}
`;

/**
 * The water bends the light, so a point inside the globe is seen out of its place. This finds
 * where, on the glass, the light of that point turns to the eye (Snell), in the only plane that
 * has the eye, the point and the center.
 */
export const BEND = /* glsl */ `
const float R = ${GLOBE.radius.toFixed(4)};
const float WATER = 1.34;
float miss(float s, float c, float a, float b, float far) {
  float out_ = far * s / sqrt(far * far + R * R - 2.0 * far * R * c);
  vec2 to = vec2(a - R * c, b - R * s);
  return out_ - WATER * (b * c - a * s) / length(to);
}
vec3 bend(vec3 p, vec3 eye) {
  float far = length(eye);
  vec3 u = eye / far;
  float a = dot(p, u);
  vec3 w = p - a * u;
  float b = length(w);
  w = b > 1e-6 ? w / b : vec3(0.0);
  float low = 0.0;
  float high = min(atan(b, a), acos(R / far));
  for (int i = 0; i < 4; i++) {
    float middle = 0.5 * (low + high);
    if (miss(sin(middle), cos(middle), a, b, far) < 0.0) low = middle; else high = middle;
  }
  float fl = miss(sin(low), cos(low), a, b, far);
  float fh = miss(sin(high), cos(high), a, b, far);
  float angle = high;
  for (int i = 0; i < 3; i++) {
    angle = fh - fl > 1e-7 ? clamp(low - fl * (high - low) / (fh - fl), low, high) : high;
    float f = miss(sin(angle), cos(angle), a, b, far);
    if (f < 0.0) { low = angle; fl = f; } else { high = angle; fh = f; }
  }
  return R * (cos(angle) * u + sin(angle) * w);
}
/** The position on the screen: direction from the glass, depth from inside the water. */
vec4 seen(vec3 p, vec3 onGlass, vec3 heart, mat4 view) {
  vec4 clip = view * vec4(onGlass + heart, 1.0);
  clip.z = (distance(p, onGlass) / R - 1.0) * clip.w;
  return clip;
}
`;

/** Film curve (ACES, fitted by Stephen Hill). The studio uses the same one. */
export const FILM = /* glsl */ `
vec3 film(vec3 c) {
  c = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.432951) + 0.238081);
  c = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c;
  return clamp(c, 0.0, 1.0);
}
vec3 toScreen(vec3 c) {
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float grain(vec2 at) {
  return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453);
}
`;
