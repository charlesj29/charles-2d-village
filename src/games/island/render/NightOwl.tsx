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
import { OWL_FLIGHT_SECONDS, owlFlight, owlWings } from './owlFlight';
import { createFlyer, stepFlyer } from './comeAndGo';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { FLYING_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** It blinks every few seconds, and now and then turns its head for a while. */
const BLINK = { every: 4.3, for: 0.18 } as const;
const TURN = { every: 11, for: 2.5 } as const;
/** Where on its tree (from the sprite's top, as a share of its height; across from the middle). */
const PERCH = { down: 0.5, across: 0.18 } as const;
/** In front of the tree. */
const IN_FRONT = 0.01;

/** Which way (-1 left, 1 right) the village well lies from here. */
function villageSide(world: World, x: number): -1 | 1 {
  const well = world.objects.find((o) => o.kind === 'well');
  return well && well.x < x ? -1 : 1;
}

interface NightOwlProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** An owl in a tree by the village at night, its eyes catching the light: it glides in at dusk, and off at dawn. */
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
      // It lives on the other side of the village, and crosses it on the way.
      side: villageSide(world, middleX / tile),
    };
  }, [world, atlas, tile]);
  const geometries = useMemo(
    () => ({
      owl: createSpriteGeometry(owlFrame),
      eyes: createSpriteGeometry(atlas.frame(CRITTER_KEYS.owlEyes)),
      flying: createSpriteGeometry(atlas.frame(CRITTER_KEYS.owlFlying)),
      flyingEyes: createSpriteGeometry(atlas.frame(CRITTER_KEYS.owlFlyingEyes)),
    }),
    [atlas, owlFrame],
  );
  const owlMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const eyeMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(
    () => () => Object.values(geometries).forEach((geometry) => geometry.dispose()),
    [geometries],
  );
  useEffect(() => () => owlMaterial.dispose(), [owlMaterial]);
  useEffect(() => () => eyeMaterial.dispose(), [eyeMaterial]);
  const owl = useRef<Mesh>(null);
  const eyes = useRef<Mesh>(null);

  const flyer = useMemo(() => createFlyer(), []);

  useFrame(({ clock }, delta) => {
    if (!perch || !owl.current || !eyes.current) return;
    const night = lighting.uLightsOn.value >= OWL_FROM_DARK;
    stepFlyer(flyer, night, delta, 0, OWL_FLIGHT_SECONDS);
    const away = flyer.away ?? 1;
    const flying = away > 0;
    owl.current.visible = away < 1;
    eyes.current.visible = away < 1;
    if (away >= 1) return;
    const t = clock.elapsedTime;
    const turned = t % TURN.every < TURN.for;
    const blinking = !turned && t % BLINK.every < BLINK.for;
    const sitting = turned ? OWL_FRAMES.turn : blinking ? OWL_FRAMES.blink : OWL_FRAMES.look;
    const frame = flying ? owlWings(away * OWL_FLIGHT_SECONDS) : sitting;
    setAnimationFrame(owlMaterial, frame);
    setAnimationFrame(eyeMaterial, frame);
    owl.current.geometry = flying ? geometries.flying : geometries.owl;
    eyes.current.geometry = flying ? geometries.flyingEyes : geometries.eyes;
    const { dx, lift } = owlFlight(away, perch.side);
    const x = perch.x + Math.round(dx);
    // (Both pictures have the same height, its face in the same rows.)
    const y = worldYFromMapPx(perch.y - Math.round(lift)) - owlFrame.height / 2;
    const z = flying ? FLYING_Z : perch.z;
    owl.current.position.set(x, y, z);
    eyes.current.position.set(x, y, z + IN_FRONT / 10);
  });

  return (
    <group>
      <mesh ref={owl} geometry={geometries.owl} material={owlMaterial} visible={false} />
      <mesh ref={eyes} geometry={geometries.eyes} material={eyeMaterial} visible={false} />
    </group>
  );
}
