import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import { hashCoords } from '@/shared/engine/random';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BIRD_FRAMES, birdKey } from '../assets/paintBirds';
import { FLOUR_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { WINDMILL_HUB_AT, WINDMILL_SPRITE } from '../core/world/windmill';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { capBirdAt, capBirdCycle, flourPuffAt } from './windmillVisits';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Where the bird sits on the cap and where the flour comes out (sprite px from its top-left). */
const PERCH = { x: WINDMILL_HUB_AT.x + 4, y: 8 } as const;
const DOOR_FOOT = { x: WINDMILL_HUB_AT.x + 3, y: 74 } as const;
/** Busy only by day: once the lamps are this far on, the miller is done. */
const DUSK = 0.5;
/** Out of 3: visits the bird skips (so it comes now and then, not like clockwork). */
const SKIPS = 1;
const VISIT_SEED = 0xb12d;
/** The bird sits behind the sails (they turn in front of the cap); the flour in front of the door. */
const BEHIND_SAILS = 0.0005;
const IN_FRONT = 0.002;
const PUFFS = 2;

interface WindmillLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** A sparrow that comes to sit on the windmill's cap now and then; flour puffing out at the door. */
export function WindmillLife({
  world,
  state,
  atlas,
  lighting,
}: WindmillLifeProps): JSX.Element | null {
  const mill = useMemo(() => world.objects.find((o) => o.kind === 'windmill'), [world]);
  const birdFrame = atlas.frame(birdKey('brown'));
  const geometries = useMemo(
    () => ({
      bird: createSpriteGeometry(birdFrame),
      flour: FLOUR_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
      // An odd-sized puff sits half a pixel over, so its pixels land on the grid.
      flourHalf: FLOUR_KEYS.map((key) => (atlas.frame(key).width % 2 === 1 ? 0.5 : 0)),
    }),
    [atlas, birdFrame],
  );
  const birdMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const flourMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.bird.dispose();
      geometries.flour.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => birdMaterial.dispose(), [birdMaterial]);
  useEffect(() => () => flourMaterial.dispose(), [flourMaterial]);
  const bird = useRef<Mesh>(null);
  const puffs = useRef<(Mesh | null)[]>([]);
  /** The visit under way, and whether the bird came for it (decided as it starts). */
  const visit = useRef({ cycle: -1, comes: false });

  const tile = ISLAND_CONFIG.map.tileSizePx;
  const place = useMemo(() => {
    if (!mill) return null;
    const { footprint } = OBJECT_REGISTRY.windmill;
    const footY = (mill.y + footprint.height) * tile;
    const left = (mill.x + footprint.width / 2) * tile - WINDMILL_SPRITE.width / 2;
    return { footY, left, top: footY - WINDMILL_SPRITE.height, z: standingSpriteZ(footY) };
  }, [mill, tile]);

  useFrame(({ clock }) => {
    if (!place) return;
    const t = clock.elapsedTime;
    const busy =
      lighting.uLightsOn.value < DUSK && state.weather.intensity < ISLAND_CONFIG.rainyDay.shelterAt;
    const cycle = capBirdCycle(t);
    if (cycle !== visit.current.cycle) {
      visit.current = { cycle, comes: busy && hashCoords(cycle, 0, VISIT_SEED) % 3 >= SKIPS };
    }
    const at = visit.current.comes ? capBirdAt(t) : null;
    if (bird.current) {
      bird.current.visible = at !== null;
      if (at) {
        setAnimationFrame(birdMaterial, BIRD_FRAMES[at.pose]);
        bird.current.scale.x = at.facing === 'right' ? -1 : 1;
        bird.current.position.set(
          place.left + PERCH.x + at.dx,
          worldYFromMapPx(place.top + PERCH.y + at.dy) + birdFrame.height / 2,
          place.z + BEHIND_SAILS,
        );
      }
    }
    for (let n = 0; n < PUFFS; n++) {
      const mesh = puffs.current[n];
      if (!mesh) continue;
      const puff = busy ? flourPuffAt(t, n) : null;
      mesh.visible = puff !== null;
      if (!puff) continue;
      const geometry = geometries.flour[puff.size];
      if (geometry) mesh.geometry = geometry;
      const half = geometries.flourHalf[puff.size] ?? 0;
      mesh.position.set(
        place.left + DOOR_FOOT.x + puff.dx + half,
        worldYFromMapPx(place.top + DOOR_FOOT.y + puff.dy) - half,
        place.z + IN_FRONT,
      );
    }
  });

  if (!place) return null;
  return (
    <group>
      <mesh ref={bird} geometry={geometries.bird} material={birdMaterial} visible={false} />
      {Array.from({ length: PUFFS }, (_, n) => (
        <mesh
          key={n}
          ref={(m) => {
            puffs.current[n] = m;
          }}
          geometry={geometries.flour[0]}
          material={flourMaterial}
          visible={false}
        />
      ))}
    </group>
  );
}
