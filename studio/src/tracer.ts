import { initUNetFromURL } from 'oidn-webgpu';
import { OIDNDenoiser, WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import {
  Camera,
  HalfFloatType,
  NoToneMapping,
  RenderTarget,
  Scene,
  WebGPURenderer,
} from 'three/webgpu';

export interface Picture {
  width: number;
  height: number;
  /** Linear light, RGBA, from the top left corner. */
  data: Float32Array;
}

/** Follows the path of the light for real, hundreds of times for each point of the photo. */
export class Tracer {
  private constructor(
    private readonly renderer: WebGPURenderer,
    private readonly tracer: WebGPUPathTracer,
  ) {}

  static async open(): Promise<Tracer> {
    const renderer = new WebGPURenderer({ antialias: false, trackTimestamp: true } as any);
    await renderer.init();
    renderer.toneMapping = NoToneMapping;
    renderer.setClearColor(0x000000, 1);
    document.body.append(renderer.domElement);
    const tracer = new WebGPUPathTracer(renderer);
    tracer.synchronizeRenderSize = false;
    tracer.renderToCanvas = false;
    tracer.dynamicLowRes = false;
    tracer.renderDelay = 0;
    tracer.fadeDuration = 0;
    tracer.targetFrameTime = 120;
    tracer.maxBounces = 9;
    tracer.clampIndirect = 12;
    return new Tracer(renderer, tracer);
  }

  async shoot(
    scene: Scene,
    camera: Camera,
    width: number,
    height: number,
    samples: number,
    clean = true,
  ): Promise<Picture> {
    const { tracer, renderer } = this;
    const denoiser = clean
      ? new OIDNDenoiser({ initUNetFromURL, auxWeightsUrl: '/weights/rt_hdr_alb_nrm.tza' } as any)
      : null;
    tracer.setDenoiser(denoiser);
    tracer.setSize(width, height);
    tracer.maxSamples = samples;
    await tracer.setScene(scene, camera);
    let done = false;
    let problem: Error | null = null;
    const finish = () => (done = true);
    tracer.addEventListener('complete', finish);
    denoiser?.addEventListener('error', (event: any) => (problem = event.error));
    while (!done) {
      if (problem) throw problem;
      tracer.renderSample();
      await new Promise(requestAnimationFrame);
    }
    tracer.removeEventListener('complete', finish);
    const target = new RenderTarget(width, height, { type: HalfFloatType, depthBuffer: false });
    tracer.renderTo(target, { output: 'beauty', resize: false } as any);
    const raw = (await renderer.readRenderTargetPixelsAsync(
      target,
      0,
      0,
      width,
      height,
    )) as Uint16Array;
    target.dispose();
    return { width, height, data: unpack(raw, width, height) };
  }
}

function unpack(raw: Uint16Array, width: number, height: number): Float32Array {
  const stride = raw.length / height;
  const data = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width * 4; x++) data[y * width * 4 + x] = fromHalf(raw[y * stride + x]);
  }
  return data;
}

function fromHalf(h: number): number {
  const sign = h & 0x8000 ? -1 : 1;
  const exponent = (h >> 10) & 31;
  const fraction = h & 1023;
  if (exponent === 0) return (sign * fraction) / 16777216;
  return sign * 2 ** (exponent - 15) * (1 + fraction / 1024);
}
