import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BOAT_FRAMES, BOAT_KEYS } from '../assets/paintBoat';
import { ISLAND_CONFIG } from '../core/config';
import { boatNow, snowingSeason, villageTime, type GameState } from '../core/game/gameState';
import { boatDay, cratesAt } from '../core/systems/boat';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The hull sits this far into the water below the middle of its tile (map pixels). */
const WATERLINE_PX = 5;
/** It rocks gently on the water: up and down by a pixel, this often (seconds). */
const BOB_SECONDS = 1.6;
/** Before each crate goes ashore the sailor lifts it for this share of the time between crates. */
const LIFT_SHARE = 0.45;
/** A crate's (or sack's) bottom sits this far below the middle of its tile. */
const CRATE_FOOT_PX = 4;

interface BoatAtDockProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The boat on its mornings: in across the lake, moored by the dock, crates set on the shore. */
export function BoatAtDock({ state, atlas, lighting }: BoatAtDockProps): JSX.Element | null {
  const places = state.boat;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const settings = ISLAND_CONFIG.boat;
  const sideFrame = atlas.frame(BOAT_KEYS.side);
  const endFrame = atlas.frame(BOAT_KEYS.end);
  const cargo = useMemo(
    () =>
      (places?.crates ?? []).map((spot, i) => ({
        spot,
        frame: atlas.frame(i % 2 === 0 ? BOAT_KEYS.crate : BOAT_KEYS.sack),
      })),
    [places, atlas],
  );
  const geometries = useMemo(
    () => ({
      side: createSpriteGeometry(sideFrame),
      end: createSpriteGeometry(endFrame),
      cargo: cargo.map((c) => createSpriteGeometry(c.frame)),
    }),
    [sideFrame, endFrame, cargo],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const cargoMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.side.dispose();
      geometries.end.dispose();
      geometries.cargo.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => cargoMaterial.dispose(), [cargoMaterial]);
  const side = useRef<Mesh>(null);
  const end = useRef<Mesh>(null);
  const cargoMeshes = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    if (!places || !side.current || !end.current) return;
    const time = villageTime(state);
    // (In winter the lake's edge is frozen: the boat stays at home.)
    const today = boatDay(state.day, settings) && !snowingSeason(state, ISLAND_CONFIG);
    // (On a visitor day it comes back in the evening to take them home.)
    const boat = boatNow(state, ISLAND_CONFIG);
    const sideOn = boat !== null && (boat.facing === 'left' || boat.facing === 'right');
    side.current.visible = sideOn;
    end.current.visible = boat !== null && !sideOn;
    if (boat) {
      // Lifting a crate just before it goes ashore; furled while moored; under sail otherwise.
      const sinceMoored = (time - settings.mooredAt) / settings.crateEvery;
      const lifting =
        boat.moored && sinceMoored < places.crates.length && sinceMoored % 1 > 1 - LIFT_SHARE;
      setAnimationFrame(
        material,
        lifting ? BOAT_FRAMES.lifting : boat.moored ? BOAT_FRAMES.moored : BOAT_FRAMES.sailing,
      );
      const mesh = sideOn ? side.current : end.current;
      const frame = sideOn ? sideFrame : endFrame;
      const bob = Math.sin((clock.elapsedTime / BOB_SECONDS) * Math.PI * 2) > 0 ? 1 : 0;
      const x = Math.round((boat.x + 0.5) * tile);
      const footY = Math.round((boat.y + 0.5) * tile + WATERLINE_PX);
      // (The side view is drawn facing right.)
      mesh.scale.x = sideOn && boat.facing === 'left' ? -1 : 1;
      mesh.position.set(x, worldYFromMapPx(footY - bob) + frame.height / 2, standingSpriteZ(footY));
    }
    const shown = today ? cratesAt(time, places, settings) : 0;
    cargo.forEach((c, i) => {
      const mesh = cargoMeshes.current[i];
      if (!mesh) return;
      mesh.visible = i < shown;
      if (!mesh.visible) return;
      const footY = (c.spot.y + 0.5) * tile + CRATE_FOOT_PX;
      mesh.position.set(
        (c.spot.x + 0.5) * tile,
        worldYFromMapPx(footY) + c.frame.height / 2,
        standingSpriteZ(footY),
      );
    });
  });

  if (!places) return null;
  return (
    <group>
      <mesh ref={side} geometry={geometries.side} material={material} visible={false} />
      <mesh ref={end} geometry={geometries.end} material={material} visible={false} />
      {cargo.map((_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            cargoMeshes.current[i] = mesh;
          }}
          geometry={geometries.cargo[i]}
          material={cargoMaterial}
          visible={false}
        />
      ))}
    </group>
  );
}
