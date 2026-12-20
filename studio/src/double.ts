// The globe that the studio photographs. The page replaces the glass and the village with live ones.
import { Group, MeshPhysicalMaterial, SphereGeometry } from 'three/webgpu';
import { GLOBE } from '../../src/scene/measures';
import { base } from './base';
import { group, place, solid } from './kit';
import { stage, village } from './village/village';

export function globe(withRides: boolean): Group {
  const water = new MeshPhysicalMaterial({
    roughness: 0,
    transmission: 1,
    ior: 1.34,
    thickness: 1,
    color: '#ffffff',
  });
  const glass = solid(new SphereGeometry(GLOBE.radius, 128, 96), water);
  // The lamps inside light the table straight through the glass.
  glass.visibleToShadowRays = false;
  const inside = group(glass, village().model());
  if (withRides) inside.add(stage().model());
  return group(base(), place(inside, [0, GLOBE.center, 0]));
}
