import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { doorGlowKey, OPEN_DOOR_STAGES, openDoorKey } from '../assets/paintOpenDoors';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import { doorShown, type Resident } from '../core/systems/doorways';
import type { World } from '../core/world/world';
import { cutToSeen, footOnTheWay, seenThrough } from './doorFigure';
import { frontDoors } from './frontDoors';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createLightsMaterial, createSpriteMaterial } from './spriteMaterial';
import { walkerLook, type Walker } from './walkerLook';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Over the house and what the seasons hang on its door (+0.0015 at most); whoever steps through in front. */
const OPEN_DOOR_Z = 0.0016;
const GLOW_Z = 0.0017;
const FIGURE_Z = 0.0018;

interface HomeDoorsProps {
  readonly state: GameState;
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The doors of the houses standing open (lit from within after dark), and whoever steps through them. */
export function HomeDoors({ state, world, atlas, lighting }: HomeDoorsProps): JSX.Element {
  const doors = useMemo(() => frontDoors(world, atlas), [world, atlas]);
  const art = useMemo(
    () =>
      doors.map(({ key }) => ({
        ajar: createSpriteGeometry(atlas.frame(openDoorKey(key, 'ajar'))),
        open: createSpriteGeometry(atlas.frame(openDoorKey(key, 'open'))),
        glow: {
          ajar: createSpriteGeometry(atlas.frame(doorGlowKey(key, 'ajar'))),
          open: createSpriteGeometry(atlas.frame(doorGlowKey(key, 'open'))),
        },
      })),
    [doors, atlas],
  );
  useEffect(
    () => () => {
      for (const house of art) {
        for (const stage of OPEN_DOOR_STAGES) {
          house[stage].dispose();
          house.glow[stage].dispose();
        }
      }
    },
    [art],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const glow = useMemo(() => createLightsMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => glow.dispose(), [glow]);
  const walkers = useMemo((): Walker[] => {
    const p = state.playmates;
    return [
      ...state.villagers.map((who) => ({ kind: 'villager', who }) as const),
      ...(p ? [{ kind: 'kid', who: p.kid } as const] : []),
      ...(p?.friend ? [{ kind: 'friend', who: p.friend } as const] : []),
    ];
  }, [state]);
  const figures = useMemo(
    () =>
      new Map<Resident, ReturnType<typeof createSpriteGeometry>>(
        walkers.map((walker) => [
          walker.who,
          createSpriteGeometry(atlas.frame(walkerLook(state, walker, 'in', 0).key)),
        ]),
      ),
    [walkers, atlas, state],
  );
  useEffect(() => () => figures.forEach((g) => g.dispose()), [figures]);
  const openMeshes = useRef<(Mesh | null)[]>([]);
  const glowMeshes = useRef<(Mesh | null)[]>([]);
  const walkerMeshes = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    const { homeLife, map, player } = ISLAND_CONFIG;
    doors.forEach(({ tile }, i) => {
      const [mesh, glowMesh, house] = [openMeshes.current[i], glowMeshes.current[i], art[i]];
      if (!mesh || !glowMesh || !house) return;
      const shown = doorShown(state.doorways, tile, homeLife);
      mesh.visible = shown !== 'shut';
      glowMesh.visible = mesh.visible;
      if (shown === 'shut') return;
      mesh.geometry = house[shown];
      glowMesh.geometry = house.glow[shown];
    });
    walkers.forEach((walker, i) => {
      const mesh = walkerMeshes.current[i];
      const geometry = figures.get(walker.who);
      if (!mesh || !geometry) return;
      const passage = state.doorways.passing.get(walker.who);
      const door = passage && doors.find(({ tile }) => tile === passage.door);
      mesh.visible = false;
      if (!passage || !door) return;
      const { key, frame: index } = walkerLook(state, walker, passage.way, passage.seconds);
      const frame = atlas.frame(key);
      const { doorway } = door;
      const middle = (doorway.left + doorway.right) / 2;
      const stepY = (Math.floor(passage.door / world.width) + 0.5) * map.tileSizePx;
      const footY = footOnTheWay(
        Math.round(playerFootY(stepY, player)),
        doorway.bottom,
        passage.way,
        passage.seconds / homeLife.throughSeconds,
      );
      const figure = {
        left: middle - frame.width / 2,
        right: middle + frame.width / 2,
        top: footY - frame.height,
        bottom: footY,
      };
      const seen = seenThrough(figure, footY, doorway);
      if (!seen) return;
      cutToSeen(geometry, frame, index, figure, seen);
      mesh.visible = true;
      mesh.position.set(
        middle,
        worldYFromMapPx(footY - frame.height / 2),
        Math.max(door.z + FIGURE_Z, standingSpriteZ(footY)),
      );
    });
  });

  return (
    <group>
      {doors.map(({ key, doorway, z }, i) => {
        const x = (doorway.left + doorway.right) / 2;
        const y = worldYFromMapPx((doorway.top + doorway.bottom) / 2);
        return (
          <group key={`${key}:${String(i)}`}>
            <mesh
              ref={(mesh) => {
                openMeshes.current[i] = mesh;
              }}
              geometry={art[i]?.open}
              material={material}
              position={[x, y, z + OPEN_DOOR_Z]}
              visible={false}
            />
            <mesh
              ref={(mesh) => {
                glowMeshes.current[i] = mesh;
              }}
              geometry={art[i]?.glow.open}
              material={glow}
              position={[x, y, z + GLOW_Z]}
              visible={false}
            />
          </group>
        );
      })}
      {walkers.map(({ who, kind }, i) => (
        <mesh
          key={`${kind}:${String(i)}`}
          ref={(mesh) => {
            walkerMeshes.current[i] = mesh;
          }}
          geometry={figures.get(who)}
          material={material}
          visible={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
