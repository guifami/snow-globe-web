// Puts the picture together: the photo of the room, the village inside the water, the glass, the base and the film.
import {
  CustomBlending,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix3,
  Matrix4,
  NoBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Camera,
  Color,
  LinearSRGBColorSpace,
  NoToneMapping,
  RedFormat,
  RepeatWrapping,
  Scene as Stage,
  UnsignedByteType,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { Circle, Ice, Moment, Scene } from '../app/ports/theater';
import { Air } from './air';
import { Film } from './film';
import { iceFerns } from './frost';
import { BASE_FRAGMENT, GLASS_FRAGMENT, PART_VERTEX } from './glass';
import { develop } from './glsl';
import { Lens, Rect } from './lens';
import { FRAMES, GLOBE } from './measures';
import { Model } from './models';
import { Album, AROUND_CIRCUITS, CIRCUITS, openAlbum, weights } from './photos';
import { Plaque } from './plaque';
import { darkroom, Layer, material, Uniforms, WHOLE } from './screen';
import { Village } from './village';

const PHOTO = /* glsl */ `
in vec2 uv;
uniform vec4 part;
out vec4 result;
${develop(9)}
void main() { result = vec4(light(part.xy + uv * part.zw), 1.0); }
`;

const PANORAMA = /* glsl */ `
in vec2 uv;
out vec4 result;
${develop(7)}
void main() { result = vec4(light(uv), 1.0); }
`;

const FOOT = new Vector3(0, 0, 0);
const CENTER = new Vector3(0, GLOBE.center, 0);
/** Below this, the picture loses detail. */
const ROUGHEST = 0.55;
const OVER = {
  transparent: true,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
} as const;

export class GlobeScene implements Scene {
  private readonly renderer: WebGLRenderer;
  private readonly film = new Film();
  private readonly plaque = new Plaque();
  private readonly village: Village;
  private readonly air: Air;
  private readonly things = new Stage();
  private readonly nobody = new Camera();
  private readonly inside: WebGLRenderTarget;
  private readonly around: WebGLRenderTarget;
  private readonly panorama: Layer;
  private readonly photo: Layer;
  private readonly glassLayer: Layer;
  private readonly baseLayer: Layer;
  private readonly shared: Uniforms;
  private readonly iceMap: DataTexture;
  private readonly observer: ResizeObserver;
  private lens: Lens;
  private album: Album;
  private loading = false;
  private part: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private size = { width: 1, height: 1 };
  private finest = 1;
  private ratio = 1;
  private frames = 0;
  private slow = 0;
  private before = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    lens: Lens,
    album: Album,
    village: Model,
    movers: Model,
  ) {
    this.lens = lens;
    this.album = album;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.outputColorSpace = LinearSRGBColorSpace;

    this.around = darkroom(1024, 512, {
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      wrapS: RepeatWrapping,
    });
    this.inside = darkroom(2, 2, {
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      depthBuffer: true,
      samples: 4,
    });
    this.iceMap = new DataTexture(new Uint8Array(128 * 128), 128, 128, RedFormat, UnsignedByteType);
    this.iceMap.minFilter = this.iceMap.magFilter = LinearFilter;

    this.shared = {
      view: { value: new Matrix4() },
      turn: { value: new Matrix3() },
      heart: { value: new Vector3() },
      eye: { value: new Vector3() },
      focal: { value: 1 },
      time: { value: 0 },
      around: { value: this.around.texture },
    };
    this.village = new Village(this.things, village, movers, this.shared);
    this.air = new Air(this.things, this.shared);

    const weight = () => ({ value: new Array(9).fill(0) });
    this.panorama = new Layer(
      material(
        WHOLE,
        PANORAMA,
        { shots: { value: album.around }, weight: { value: new Array(7).fill(0) } },
        { blending: NoBlending },
      ),
    );
    this.photo = new Layer(
      material(
        WHOLE,
        PHOTO,
        { shots: { value: album.photos }, weight: weight(), part: { value: [0, 0, 1, 1] } },
        { blending: NoBlending },
      ),
    );
    this.glassLayer = new Layer(
      material(
        PART_VERTEX,
        GLASS_FRAGMENT,
        {
          placed: { value: new Matrix3() },
          rays: { value: [] },
          eye: this.shared['eye'],
          time: this.shared['time'],
          around: this.shared['around'],
          inside: { value: this.inside.texture },
          ferns: { value: iceFerns() },
          ice: { value: this.iceMap },
          frozen: { value: 0 },
        },
        OVER,
      ),
    );
    this.baseLayer = new Layer(
      material(
        PART_VERTEX,
        BASE_FRAGMENT,
        {
          placed: { value: new Matrix3() },
          rays: { value: [] },
          eyeAtTable: { value: lens.eye },
          shots: { value: album.bases },
          weight: weight(),
          mask: { value: album.mask },
          plaque: { value: this.plaque.texture },
        },
        OVER,
      ),
    );
    this.observer = new ResizeObserver(() => this.fit());
    this.observer.observe(canvas);
    this.fit();
  }

  engrave(text: string, below: string): void {
    this.plaque.engrave(text, below);
  }

  freeze(ice: Ice | null): void {
    this.glassLayer.uniforms['frozen'].value = ice ? 1 : 0;
    if (!ice) return;
    (this.iceMap.image.data as Uint8Array).set(ice.film);
    this.iceMap.needsUpdate = true;
  }

  glass(): Circle {
    const { width, height } = this.canvas.getBoundingClientRect();
    const around = this.lens.around(CENTER);
    return {
      x: ((around.x + around.w / 2 - this.part.x) / this.part.w) * width,
      y: ((around.y + around.h / 2 - this.part.y) / this.part.h) * height,
      radius: ((around.w / 2 / this.part.w) * width) / 1.015,
    };
  }

  draw(moment: Moment): void {
    this.measure(moment.time);
    this.render(moment);
  }

  async photograph(moment: Moment): Promise<Blob> {
    this.render(moment);
    return new Promise((done, fail) =>
      this.canvas.toBlob(
        (blob) => (blob ? done(blob) : fail(new Error('No picture'))),
        'image/jpeg',
        0.93,
      ),
    );
  }

  dispose(): void {
    this.observer.disconnect();
    this.film.dispose();
    this.inside.dispose();
    this.around.dispose();
    this.renderer.dispose();
  }

  private render({
    time,
    lights,
    flakes,
    sparks,
    flash,
    gilded,
    glare,
    rides,
    pose,
  }: Moment): void {
    const { renderer, shared, lens, album, part } = this;
    const mix = weights(lights);

    // 1. What there is around the globe, for the reflections and for the light of the room.
    this.panorama.uniforms['weight'].value = AROUND_CIRCUITS.map(
      (name, i) => mix[i] * album.aroundScales[name],
    );
    this.panorama.draw(renderer, this.around);

    // 2. The globe in the hand: a small turn around its foot.
    const held = new Matrix4().makeRotationZ(pose.tilt).setPosition(0, pose.lift, 0);
    const heart = CENTER.clone().applyMatrix4(held);
    const around = lens.around(heart);
    (shared['view'].value as Matrix4).copy(lens.toPart(around));
    (shared['turn'].value as Matrix3).setFromMatrix4(
      held.clone().multiply(new Matrix4().makeRotationY(pose.spin)),
    );
    (shared['heart'].value as Vector3).copy(heart);
    (shared['eye'].value as Vector3).copy(lens.eye).sub(heart);
    shared['time'].value = time;
    shared['focal'].value =
      (this.inside.height * 0.5) / Math.tan((FRAMES[lens.kind].angle * Math.PI) / 360) / around.h;
    this.village.light(lights, flash);
    this.village.move(rides, time);
    this.air.uniforms['village'].value = [
      1.6 * lights.homes + 1.5 * lights.gold + lights.colors,
      0.9 * lights.homes + lights.gold + lights.colors,
      0.4 * lights.homes + 0.5 * lights.gold + lights.colors,
    ];
    this.air.uniforms['flash'].value = [flash, flash * 0.85, flash * 0.7];
    this.air.uniforms['gilded'].value = gilded;
    this.air.uniforms['glare'].value = glare;
    this.air.update(flakes, sparks);
    renderer.setRenderTarget(this.inside);
    renderer.setClearColor(new Color(0), 0);
    renderer.clear();
    renderer.render(this.things, this.nobody);

    // 3. The photo of the room, with the lamps that are on now.
    this.photo.uniforms['weight'].value = CIRCUITS.map(
      (name, i) => mix[i] * album.scales[name].photo,
    );
    this.photo.uniforms['part'].value = [part.x, 1 - part.y - part.h, part.w, part.h];
    this.photo.draw(renderer, this.film.picture);

    // 4. The glass over it, and the base over the glass.
    this.place(this.glassLayer, around, null);
    this.glassLayer.draw(renderer, this.film.picture);
    this.baseLayer.uniforms['weight'].value = CIRCUITS.map(
      (name, i) => mix[i] * album.scales[name].base,
    );
    this.place(this.baseLayer, album.base, held);
    this.baseLayer.draw(renderer, this.film.picture);

    this.film.project(renderer, time);
  }

  /** Puts a part of the photo on the screen. When the globe is in the hand, the base goes along. */
  private place(layer: Layer, rect: Rect, held: Matrix4 | null): void {
    const { lens, part } = this;
    const { x, y, w, h } = rect;
    const placed = layer.uniforms['placed'].value as Matrix3;
    const toPart = new Matrix3().set(
      2 / part.w,
      0,
      (-2 * part.x) / part.w - 1,
      0,
      -2 / part.h,
      (2 * part.y) / part.h + 1,
      0,
      0,
      1,
    );
    placed.set(w, 0, x, 0, -h, y + h, 0, 0, 1);
    if (held) {
      const foot = lens.project(FOOT);
      const now = lens.project(FOOT.clone().applyMatrix4(held));
      const angle = -Math.asin(held.elements[1]);
      const [c, s, a] = [Math.cos(angle), Math.sin(angle), lens.aspect];
      const move = new Matrix3().set(
        c,
        -s / a,
        now.x - c * foot.x + (s / a) * foot.y,
        s * a,
        c,
        now.y - s * a * foot.x - c * foot.y,
        0,
        0,
        1,
      );
      placed.premultiply(move);
    }
    placed.premultiply(toPart);
    layer.uniforms['rays'].value = lens.corners(rect);
  }

  /** Follows the size of the canvas. When it turns on its side, the other photo comes in. */
  private fit(): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    this.size = { width, height };
    this.finest = Math.min(window.devicePixelRatio, 2, Math.sqrt(4.2e6 / (width * height)));
    this.ratio = this.finest;
    const lens = Lens.for(width, height);
    if (lens.kind !== this.lens.kind && !this.loading) void this.swap(lens);
    this.resize();
  }

  private async swap(lens: Lens): Promise<void> {
    this.loading = true;
    const album = await openAlbum(lens.kind, () => undefined);
    for (const texture of [
      ...this.album.photos,
      ...this.album.bases,
      ...this.album.around,
      this.album.mask,
    ])
      texture.dispose();
    this.lens = lens;
    this.album = album;
    this.photo.uniforms['shots'].value = album.photos;
    this.baseLayer.uniforms['shots'].value = album.bases;
    this.baseLayer.uniforms['mask'].value = album.mask;
    this.panorama.uniforms['shots'].value = album.around;
    this.loading = false;
    this.fit();
  }

  private resize(): void {
    const { width, height } = this.size;
    const w = Math.round(width * this.ratio);
    const h = Math.round(height * this.ratio);
    this.part = this.lens.cover(width, height);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.film.resize(w, h);
    const around = this.lens.around(CENTER);
    const side = Math.min(1600, Math.ceil((around.h / this.part.h) * h * 1.08));
    this.inside.setSize(side, side);
  }

  /** Gives up some sharpness when the machine cannot keep up, instead of stuttering. */
  private measure(time: number): void {
    const took = time - this.before;
    this.before = time;
    this.frames++;
    if (this.frames < 20 || took > 0.25) return;
    this.slow = this.slow * 0.94 + (took > 1 / 42 ? 1 : 0) * 0.06;
    if (this.slow < 0.6 || this.ratio <= ROUGHEST * this.finest) return;
    this.ratio = Math.max(ROUGHEST * this.finest, this.ratio * 0.82);
    this.slow = 0;
    this.frames = 0;
    this.resize();
  }
}
