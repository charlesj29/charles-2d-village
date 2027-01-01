import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CRITTER_KEYS, OWL_FRAMES } from '../assets/paintCritters';
import { ISLAND_CONFIG } from '../core/config';
import { OBJECT_REGISTRY } from '../core/world/objects';
import type { World } from '../core/world/world';
import { OWL_FROM_DARK, owlTree } from '../core/systems/critterSpots';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { objectSpriteKey } from './objectSpriteKeys';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** It blinks every few seconds, and now and then turns its head for a while. */
const BLINK = { every: 4.3, for: 0.18 } as const;
const TURN = { every: 11, for: 2.5 } as const;
/** Where on its tree (from the sprite's top, as a share of its height; across from the middle). */
const PERCH = { down: 0.5, across: 0.18 } as const;
/** In front of the tree. */
const IN_FRONT = 0.01;

interface NightOwlProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** An owl in a tree by the village at night, its eyes catching the light. */
export function NightOwl({ world, atlas, lighting }: NightOwlProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const owlFrame = atlas.frame(CRITTER_KEYS.owl);
  const perch = useMemo(() => {
    const tree = owlTree(world);
    if (!tree) return null;
    const treeFrame = atlas.frame(objectSpriteKey(world, tree, atlas));
    const footY = (tree.y + 1) * tile;
    const middleX = (tree.x + OBJECT_REGISTRY[tree.kind].footprint.width / 2) * tile;
    return {
      x: Math.round(middleX + treeFrame.width * PERCH.across),
      y: Math.round(footY - treeFrame.height * (1 - PERCH.down)),
      z: standingSpriteZ(footY) + IN_FRONT,
    };
  }, [world, atlas, tile]);
  const geometries = useMemo(
    () => ({
      owl: createSpriteGeometry(owlFrame),
      eyes: createSpriteGeometry(atlas.frame(CRITTER_KEYS.owlEyes)),
    }),
    [atlas, owlFrame],
  );
  const owlMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const eyeMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(
    () => () => {
      geometries.owl.dispose();
      geometries.eyes.dispose();
    },
    [geometries],
  );
  useEffect(() => () => owlMaterial.dispose(), [owlMaterial]);
  useEffect(() => () => eyeMaterial.dispose(), [eyeMaterial]);
  const owl = useRef<Mesh>(null);
  const eyes = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const night = perch !== null && lighting.uLightsOn.value >= OWL_FROM_DARK;
    if (owl.current) owl.current.visible = night;
    if (eyes.current) eyes.current.visible = night;
    if (night && perch && owl.current && eyes.current) {
      const turned = t % TURN.every < TURN.for;
      const blinking = !turned && t % BLINK.every < BLINK.for;
      const frame = turned ? OWL_FRAMES.turn : blinking ? OWL_FRAMES.blink : OWL_FRAMES.look;
      setAnimationFrame(owlMaterial, frame);
      setAnimationFrame(eyeMaterial, frame);
      const position: [number, number, number] = [
        perch.x,
        worldYFromMapPx(perch.y) - owlFrame.height / 2,
        perch.z,
      ];
      owl.current.position.set(...position);
      eyes.current.position.set(position[0], position[1], perch.z + IN_FRONT / 10);
    }
  });

  return (
    <group>
      <mesh ref={owl} geometry={geometries.owl} material={owlMaterial} visible={false} />
      <mesh ref={eyes} geometry={geometries.eyes} material={eyeMaterial} visible={false} />
    </group>
  );
}
