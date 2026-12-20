// The two things that are in front of the photo: the glass, traced for each pixel, and the base, cut from its own photo.
import { GLOBE, PLATE } from './measures';
import { AROUND, develop } from './glsl';

/** A rectangle of the photo, put in its place on the screen, with the direction of the light at each corner. */
export const PART_VERTEX = /* glsl */ `
in vec2 corner;
uniform mat3 placed;
uniform vec3 rays[4];
out vec2 uv;
out vec3 ray;
void main() {
  uv = corner;
  ray = mix(mix(rays[0], rays[1], corner.x), mix(rays[2], rays[3], corner.x), corner.y);
  gl_Position = vec4((placed * vec3(corner, 1.0)).xy, 0.0, 1.0);
}
`;

export const GLASS_FRAGMENT = /* glsl */ `
in vec2 uv;
in vec3 ray;
uniform vec3 eye;
uniform sampler2D inside;
uniform sampler2D ferns;
uniform sampler2D ice;
uniform float frozen;
uniform float time;
out vec4 result;
${AROUND}
const float R = ${GLOBE.radius.toFixed(4)};
const float WATER = 1.34;
float fresnel(float cosine, float n) {
  float s = sqrt(max(0.0, 1.0 - (1.0 - cosine * cosine) / (n * n)));
  float a = (cosine - n * s) / (cosine + n * s);
  float b = (s - n * cosine) / (s + n * cosine);
  return 0.5 * (a * a + b * b);
}
void main() {
  vec3 d = normalize(ray);
  float along = dot(eye, d);
  float far = sqrt(max(0.0, dot(eye, eye) - along * along));
  float edge = fwidth(far);
  float cover = clamp((R - far) / edge + 0.5, 0.0, 1.0);
  if (cover <= 0.0) discard;
  float h = sqrt(max(0.0, R * R - far * far));
  vec3 at = eye + d * (-along - h);
  vec3 n = normalize(at);
  float facing = max(0.0, -dot(d, n));
  float f = fresnel(facing, 1.5);

  // Through the water and out of the other side: the room appears upside down.
  vec3 inner = refract(d, n, 1.0 / WATER);
  vec3 back = at - 2.0 * dot(inner, n) * n;
  vec3 nb = back / R;
  vec3 beyond = refract(inner, -nb, WATER);
  vec3 room = lookFrom(back, beyond, 1.2) * 0.92;
  vec4 things = texture(inside, uv);
  vec3 clear = things.rgb + room * (1.0 - min(1.0, things.a));

  // What comes back from the far wall of the glass, once more upside down.
  vec3 again = reflect(inner, -nb);
  vec3 third = again * (-2.0 * dot(again, nb) * R);
  vec3 ghost = lookAround(refract(again, -normalize(back + third), WATER), 5.0) * 0.03;
  clear += ghost * (1.0 - 0.8 * things.a);

  // The lamps of the village light the rim from inside.
  vec3 haze = textureLod(inside, mix(uv, vec2(0.5, 0.42), 0.12), 7.0).rgb;
  float rim = pow(1.0 - facing, 3.0);
  clear += haze * (0.012 + 0.55 * rim * rim);

  vec3 mirror = reflect(d, n);
  vec3 reflected = lookFrom(at, mirror, mix(0.6, 5.0, smoothstep(0.3, 0.65, facing)));
  // Old glass has dust and a few fingerprints. It only shows where there is light.
  vec3 c = clear * (1.0 - f) + reflected * f * mix(1.15, 0.12, smoothstep(0.35, 0.75, facing));

  if (frozen > 0.0) {
    vec2 spot = uv * 2.0 - 1.0;
    float film = texture(ice, uv).r;
    vec2 px = vec2(1.0 / 128.0, 0.0);
    vec2 slope = vec2(texture(ice, uv + px.xy).r - texture(ice, uv - px.xy).r, texture(ice, uv + px.yx).r - texture(ice, uv - px.yx).r);
    float crystal = texture(ferns, uv).r;
    float low = textureLod(ferns, uv, 3.5).r;
    // The ice melts from the thin parts to the ferns.
    float solid = smoothstep(0.12, 0.62, film + (crystal - 0.35) * 0.42 * step(0.02, film)) * frozen;
    vec3 blurred = textureLod(inside, uv + (crystal - low) * 0.05, 5.2).rgb * 0.62 + textureLod(inside, uv, 7.0).rgb * 0.3;
    vec3 sky = lookAround(normalize(n + vec3(0.0, 0.35, 0.0)), 6.5) * 1.6 + lookAround(mirror, 4.5) * 0.5 + vec3(0.010, 0.014, 0.022);
    vec3 white = blurred * (0.75 + 0.7 * crystal) + sky * (0.28 + 1.25 * crystal + 0.25 * low);
    c = mix(c, white, solid * (0.84 + 0.16 * crystal));
    // The finger leaves a ridge of melted ice.
    float ridge = length(slope) * solid * (1.0 - solid) * 4.0;
    c += (sky + blurred) * ridge * 1.4 * (0.6 + 0.8 * max(0.0, slope.y));
  }
  result = vec4(c, 1.0) * cover;
}
`;

export const BASE_FRAGMENT = /* glsl */ `
in vec2 uv;
in vec3 ray;
uniform vec3 eyeAtTable;
uniform sampler2D mask;
uniform sampler2D plaque;
out vec4 result;
${develop(9)}
void main() {
  float cut = texture(mask, uv).r;
  if (cut < 0.004) discard;
  vec3 c = light(uv);
  // Where this pixel touches the plate, which is a piece of a cylinder.
  vec3 d = normalize(ray);
  float a = dot(d.xz, d.xz);
  float b = dot(eyeAtTable.xz, d.xz);
  float k = dot(eyeAtTable.xz, eyeAtTable.xz) - ${(PLATE.radius ** 2).toFixed(6)};
  float h = b * b - a * k;
  if (h > 0.0) {
    vec3 p = eyeAtTable + d * ((-b - sqrt(h)) / a);
    vec2 on = vec2(atan(p.x, p.z) * ${PLATE.radius.toFixed(4)} / ${PLATE.width.toFixed(4)} + 0.5, (p.y - ${PLATE.y.toFixed(4)}) / ${PLATE.height.toFixed(4)} + 0.5);
    if (on.x > 0.0 && on.x < 1.0 && on.y > 0.0 && on.y < 1.0) {
      vec2 px = vec2(2.2 / 1536.0, 2.2 / 397.0);
      float deep = texture(plaque, on).r;
      float above = texture(plaque, on + vec2(-0.35 * px.x, px.y)).r;
      float under = texture(plaque, on - vec2(-0.35 * px.x, px.y)).r;
      // Black wax in the cut, shadow on the upper wall and light on the lower one.
      c *= 1.35;
      vec3 brass = c;
      c = mix(c, brass * vec3(0.10, 0.075, 0.05), deep * 0.94);
      c += brass * 1.5 * max(0.0, above - deep) * (1.0 - deep);
      c *= 1.0 - 0.45 * max(0.0, under - deep);
    }
  }
  result = vec4(c, 1.0) * cut;
}
`;
