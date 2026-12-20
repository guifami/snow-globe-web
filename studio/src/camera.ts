import { PhysicalCamera } from 'three-gpu-pathtracer';
import { rayStruct, wgslTagFn } from 'three-mesh-bvh/webgpu';
import { Vector3 } from 'three/webgpu';
import { Frame, GLOBE, LENS } from '../../src/scene/measures';

/** The lens of the photos. The globe lights and shades the table, but the lens looks through it. */
export class StudioCamera extends PhysicalCamera {
  constructor(
    frame: Frame,
    private readonly ghost = true,
  ) {
    super(frame.angle, frame.aspect, 0.1, 200);
    this.position.set(...LENS.eye);
    this.lookAt(new Vector3(...LENS.aim));
    const w = 1000 * frame.aspect;
    this.setViewOffset(w, 1000, (0.5 - frame.across) * w, (0.5 - frame.down) * 1000, w, 1000);
    this.bokehSize = LENS.aperture * 1000;
    this.focusDistance = this.position.distanceTo(
      new Vector3(0, GLOBE.center, GLOBE.radius * 0.35),
    );
    this.updateMatrixWorld();
  }

  getCameraRayFn() {
    const plain = (PhysicalCamera.prototype as any).getCameraRayFn.call(this);
    if (!this.ghost) return plain;
    const skip = wgslTagFn /* wgsl */ `
      fn getGhostRay( pixel: vec2u, sample: vec2f, resolution: vec2f, ray: ptr<function, ${rayStruct}> ) -> bool {
        if ( ! ${plain.fn}( pixel, sample, resolution, ray ) ) { return false; }
        let o = ray.origin;
        let d = ray.direction;
        var leave = 0.0;
        // past the glass
        let c = o - vec3f( 0.0, ${GLOBE.center}, 0.0 );
        let b = dot( c, d );
        let h = b * b - dot( c, c ) + ${(GLOBE.radius + 0.004) ** 2};
        if ( h > 0.0 ) { leave = max( leave, - b + sqrt( h ) ); }
        // past the base, a cylinder that stands on the table
        let a = dot( d.xz, d.xz );
        let k = dot( o.xz, d.xz );
        let q = k * k - a * ( dot( o.xz, o.xz ) - 0.535 );
        if ( q > 0.0 ) {
          let low = ( 0.0015 - o.y ) / d.y;
          let high = ( 0.56 - o.y ) / d.y;
          let near = max( ( - k - sqrt( q ) ) / a, min( low, high ) );
          let far = min( ( - k + sqrt( q ) ) / a, max( low, high ) );
          if ( far > near ) { leave = max( leave, far ); }
        }
        ray.origin = o + d * leave;
        return true;
      }
    `;
    return { ...plain, fn: skip };
  }
}
