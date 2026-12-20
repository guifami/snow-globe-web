import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  GLSL3,
  HalfFloatType,
  IUniform,
  LinearFilter,
  Mesh,
  RawShaderMaterial,
  RGBAFormat,
  ShaderMaterialParameters,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { PRECISION } from './glsl';

export type Uniforms = Record<string, IUniform>;

export function material(
  vertex: string,
  fragment: string,
  uniforms: Uniforms,
  options: ShaderMaterialParameters = {},
): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: PRECISION + vertex,
    fragmentShader: PRECISION + fragment,
    uniforms,
    ...options,
  });
}

/** Light without a ceiling: a lamp can be fifty times brighter than the paper. */
export function darkroom(width: number, height: number, options = {}): WebGLRenderTarget {
  return new WebGLRenderTarget(width, height, {
    type: HalfFloatType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
    ...options,
  });
}

const corners = new BufferGeometry();
corners.setAttribute('corner', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
corners.setIndex([0, 1, 2, 2, 1, 3]);

export const WHOLE = /* glsl */ `
in vec2 corner;
out vec2 uv;
void main() {
  uv = corner;
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

const nobody = new Camera();

/** One rectangle with a shader: a layer of the picture. */
export class Layer {
  private readonly mesh: Mesh<BufferGeometry, RawShaderMaterial>;

  constructor(readonly material: RawShaderMaterial) {
    material.depthTest = material.depthWrite = false;
    this.mesh = new Mesh(corners, material);
    this.mesh.frustumCulled = false;
  }

  get uniforms(): Uniforms {
    return this.material.uniforms;
  }

  draw(renderer: WebGLRenderer, target: WebGLRenderTarget | null): void {
    renderer.setRenderTarget(target);
    renderer.render(this.mesh, nobody);
  }
}
