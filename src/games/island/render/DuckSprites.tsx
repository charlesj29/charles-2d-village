import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  DUCK_FLY_FRAME_COUNT,
  DUCK_FLYING,
  DUCK_FRAMES,
  DUCK_KEYS,
  DUCK_SPRITE,
  DUCKLING_FLYING,
  DUCKLING_FRAMES,
  DUCKLING_SPRITE,
} from '../assets/paintDucks';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { isDabbling, type Duck, type DuckFamily } from '../core/systems/ducks';
import { duckFlight } from './duckFlight';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { FLYING_Z, SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The ripple moves quicker while paddling than while floating; dabbling wiggles the tail. */
const SWIM_FRAME_SECONDS = 0.3;
const FLOAT_FRAME_SECONDS = 0.7;
const DABBLE_FRAME_SECONDS = 0.22;
/** A wing beat's frame: the ducklings have to work harder. */
const FLAP_SECONDS = { mother: 0.12, duckling: 0.085 } as const;
/** Higher than this (map pixels) it flies over whatever stands by the lake. */
const OVER_THINGS_PX = 10;

function duckFrame(duck: Duck, family: DuckFamily, seconds: number): number {
  // Asleep by the shore (a duckling still catching up paddles on).
  if (family.asleep && !duck.swimming) {
    return duck.kind === 'mother' ? DUCK_FRAMES.sleep : DUCKLING_FRAMES.sleep;
  }
  if (duck.kind === 'mother' && isDabbling(family)) {
    return DUCK_FRAMES.dabble[Math.floor(seconds / DABBLE_FRAME_SECONDS) % 2] ?? 0;
  }
  const pace = duck.swimming ? SWIM_FRAME_SECONDS : FLOAT_FRAME_SECONDS;
  // Each duck's ripple runs a little out of step with the others.
  return DUCK_FRAMES.swim[Math.floor(seconds / pace + duck.id * 0.5) % 2] ?? 0;
}

interface DuckSpriteProps {
  readonly duck: Duck;
  readonly family: DuckFamily;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function DuckSprite({ duck, family, state, atlas, lighting }: DuckSpriteProps): JSX.Element {
  const meshRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);
  const isMother = duck.kind === 'mother';
  const size = isMother ? DUCK_SPRITE : DUCKLING_SPRITE;
  const wings = isMother ? DUCK_FLYING : DUCKLING_FLYING;
  const geometries = useMemo(
    () => ({
      floating: createSpriteGeometry(atlas.frame(isMother ? DUCK_KEYS.mother : DUCK_KEYS.duckling)),
      flying: createSpriteGeometry(
        atlas.frame(isMother ? DUCK_KEYS.motherFlying : DUCK_KEYS.ducklingFlying),
      ),
      shadow: createSpriteGeometry(atlas.frame(SHADOW_KEYS.tiny)),
    }),
    [atlas, isMother],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    const shadow = shadowRef.current;
    if (!mesh || !shadow) return;
    const t = state.interpolation;
    // (Off for the winter before the lake freezes, back when the ice is gone.)
    const flight = duckFlight(family.trip, duck.id, t, ISLAND_CONFIG.ducks);
    mesh.visible = flight.stage !== 'away';
    shadow.visible = flight.stage === 'flying';
    if (!mesh.visible) return;
    const x = Math.round(duck.previousX + (duck.x - duck.previousX) * t + flight.dx);
    const y = Math.round(duck.previousY + (duck.y - duck.previousY) * t);
    if (flight.stage === 'floating') {
      mesh.geometry = geometries.floating;
      setAnimationFrame(material, duckFrame(duck, family, clock.elapsedTime));
      mesh.scale.x = duck.facing === 'right' ? -1 : 1;
      // The waterline row sits on the duck's position.
      const bottom = y - size.waterline + size.height;
      mesh.position.set(x, worldYFromMapPx(bottom) + size.height / 2, standingSpriteZ(y));
      return;
    }
    mesh.geometry = geometries.flying;
    const beat = clock.elapsedTime / FLAP_SECONDS[duck.kind] + duck.id * 0.5;
    setAnimationFrame(material, Math.floor(beat) % DUCK_FLY_FRAME_COUNT);
    mesh.scale.x = family.trip?.direction === 1 ? -1 : 1;
    const bottom = y - Math.round(flight.lift) - wings.belly + wings.height;
    mesh.position.set(
      x,
      worldYFromMapPx(bottom) + wings.height / 2,
      flight.lift > OVER_THINGS_PX ? FLYING_Z : standingSpriteZ(y),
    );
    shadow.position.set(x, worldYFromMapPx(y), SHADOW_Z);
  });

  return (
    <>
      <mesh
        ref={shadowRef}
        geometry={geometries.shadow}
        material={shadowMaterial}
        visible={false}
      />
      <mesh ref={meshRef} geometry={geometries.floating} material={material} />
    </>
  );
}

interface DuckSpritesProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The duck family on the lake (shown on the island only). */
export function DuckSprites({ state, atlas, lighting }: DuckSpritesProps): JSX.Element | null {
  const family = state.ducks;
  if (!family) return null;
  return (
    <group>
      {family.ducks.map((duck) => (
        <DuckSprite
          key={duck.id}
          duck={duck}
          family={family}
          state={state}
          atlas={atlas}
          lighting={lighting}
        />
      ))}
    </group>
  );
}
