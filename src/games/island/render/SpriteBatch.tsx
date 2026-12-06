import { useEffect, useLayoutEffect, useMemo, useRef, type JSX } from 'react';
import { Object3D, type InstancedMesh } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';
import type { SpriteInstance } from './objectSprites';
import { createSpriteGeometry } from './spriteGeometry';
import type { SpriteMaterial } from './spriteMaterial';

interface SpriteBatchProps {
  readonly frame: AtlasFrame;
  readonly material: SpriteMaterial;
  readonly instances: readonly SpriteInstance[];
}

/** All copies of one sprite in a single draw call. */
export function SpriteBatch({ frame, material, instances }: SpriteBatchProps): JSX.Element {
  const meshRef = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const placer = new Object3D();
    instances.forEach((instance, index) => {
      placer.position.set(instance.x, instance.y, instance.z);
      placer.updateMatrix();
      mesh.setMatrixAt(index, placer.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [instances]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, instances.length]}
      // Instances span the whole map; per-batch culling isn't worth it for ~40 batches.
      frustumCulled={false}
    />
  );
}
