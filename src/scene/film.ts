// From light to picture: the glow of the lens, the film curve and the grain.
import { WebGLRenderer, WebGLRenderTarget } from 'three';
import { FILM } from './glsl';
import { darkroom, Layer, material, WHOLE } from './screen';

const DOWN = /* glsl */ `
in vec2 uv;
uniform sampler2D source;
uniform vec2 texel;
uniform float first;
out vec4 result;
vec3 at(float x, float y) {
  vec3 c = texture(source, uv + vec2(x, y) * texel).rgb;
  // A lamp of one pixel would blink as it moves.
  return first > 0.5 ? c / (1.0 + max(c.r, max(c.g, c.b)) * 0.12) : c;
}
void main() {
  vec3 c = at(0.0, 0.0) * 4.0 + at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0);
  result = vec4(c / 8.0, 1.0);
}
`;

const UP = /* glsl */ `
in vec2 uv;
uniform sampler2D source;
uniform sampler2D sharp;
uniform vec2 texel;
uniform float spread;
out vec4 result;
void main() {
  vec3 c = vec3(0.0);
  c += texture(source, uv + vec2(-1.0, 0.0) * texel).rgb * 2.0;
  c += texture(source, uv + vec2(1.0, 0.0) * texel).rgb * 2.0;
  c += texture(source, uv + vec2(0.0, 1.0) * texel).rgb * 2.0;
  c += texture(source, uv + vec2(0.0, -1.0) * texel).rgb * 2.0;
  c += texture(source, uv + texel).rgb + texture(source, uv - texel).rgb;
  c += texture(source, uv + texel * vec2(1.0, -1.0)).rgb + texture(source, uv + texel * vec2(-1.0, 1.0)).rgb;
  result = vec4(mix(texture(sharp, uv).rgb, c / 12.0, spread), 1.0);
}
`;

const DEVELOP = /* glsl */ `
in vec2 uv;
uniform sampler2D picture;
uniform sampler2D glow;
uniform float time;
uniform float exposure;
uniform vec2 size;
out vec4 result;
${FILM}
void main() {
  vec3 c = mix(texture(picture, uv).rgb, texture(glow, uv).rgb, 0.085);
  vec2 off = (uv - 0.5) * vec2(1.0, 0.9);
  c *= exposure * (1.0 - 0.42 * dot(off, off));
  c = toScreen(film(c));
  float noise = grain(floor(uv * size) + fract(time) * 61.0) - 0.5;
  result = vec4(c + noise * 0.018, 1.0);
}
`;

const STEPS = 6;

export class Film {
  readonly picture: WebGLRenderTarget;
  private readonly small: WebGLRenderTarget[] = [];
  private readonly large: WebGLRenderTarget[] = [];
  private readonly down = new Layer(
    material(WHOLE, DOWN, {
      source: { value: null },
      texel: { value: [0, 0] },
      first: { value: 0 },
    }),
  );
  private readonly up = new Layer(
    material(WHOLE, UP, {
      source: { value: null },
      sharp: { value: null },
      texel: { value: [0, 0] },
      spread: { value: 0.62 },
    }),
  );
  private readonly develop = new Layer(
    material(WHOLE, DEVELOP, {
      picture: { value: null },
      glow: { value: null },
      time: { value: 0 },
      exposure: { value: 1 },
      size: { value: [1, 1] },
    }),
  );

  constructor() {
    this.picture = darkroom(2, 2);
    for (let i = 0; i < STEPS; i++) {
      this.small.push(darkroom(2, 2));
      if (i < STEPS - 1) this.large.push(darkroom(2, 2));
    }
  }

  resize(width: number, height: number): void {
    this.picture.setSize(width, height);
    for (let i = 0; i < STEPS; i++) {
      const w = Math.max(2, width >> (i + 1));
      const h = Math.max(2, height >> (i + 1));
      this.small[i].setSize(w, h);
      this.large[i]?.setSize(w, h);
    }
    this.develop.uniforms['size'].value = [width, height];
  }

  project(renderer: WebGLRenderer, time: number): void {
    let source = this.picture;
    this.small.forEach((target, i) => {
      const { uniforms } = this.down;
      uniforms['source'].value = source.texture;
      uniforms['texel'].value = [1 / source.width, 1 / source.height];
      uniforms['first'].value = i ? 0 : 1;
      this.down.draw(renderer, target);
      source = target;
    });
    for (let i = STEPS - 2; i >= 0; i--) {
      const { uniforms } = this.up;
      uniforms['source'].value = source.texture;
      uniforms['sharp'].value = this.small[i].texture;
      uniforms['texel'].value = [1 / source.width, 1 / source.height];
      this.up.draw(renderer, this.large[i]);
      source = this.large[i];
    }
    const { uniforms } = this.develop;
    uniforms['picture'].value = this.picture.texture;
    uniforms['glow'].value = source.texture;
    uniforms['time'].value = time;
    this.develop.draw(renderer, null);
  }

  dispose(): void {
    for (const target of [this.picture, ...this.small, ...this.large]) target.dispose();
  }
}
