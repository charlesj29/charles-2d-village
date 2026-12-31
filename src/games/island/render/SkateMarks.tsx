import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  SKATE_MARK_FRAME_COUNT,
  SKATE_MARK_KEYS,
  type SkateMarkWay,
} from '../assets/paintSkateMarks';
import { ISLAND_CONFIG } from '../core/config';
import type { Player } from '../core/entities/player';
import { onIsland, type GameState } from '../core/game/gameState';
import { ISLAND_MAP } from '../core/game/mapTravel';
import { printFrame } from './footprints';
import type { LightingUniforms } from './lighting';
import { openLake } from './openLake';
import { placeTopLeft } from './rodPose';
import { skateMark, type SkateMark } from './skateMarkWays';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SEASON_GROUND_Z } from './worldSpace';

interface SkateMarksProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

const WAYS = Object.keys(SKATE_MARK_KEYS) as SkateMarkWay[];

/**
 * The scratches skates leave on the frozen lake (yours and the villagers'): a pale line behind each
 * glide, fading back into the ice. Gone when the lake thaws. Renders a fixed pool of marks.
 */
export function SkateMarks({ state, atlas, lighting }: SkateMarksProps): JSX.Element {
  const settings = ISLAND_CONFIG.skating;
  const frames = useMemo(
    () => new Map(WAYS.map((way) => [way, atlas.frame(SKATE_MARK_KEYS[way])])),
    [atlas],
  );
  const geometries = useMemo(
    () => new Map([...frames].map(([way, frame]) => [way, createSpriteGeometry(frame)])),
    [frames],
  );
  // One material per frame (fresh, older, faint): each mark picks the one for its age.
  const materials = useMemo(
    () =>
      Array.from({ length: SKATE_MARK_FRAME_COUNT }, (_, frame) => {
        const material = createSpriteMaterial(atlas.texture, lighting);
        setAnimationFrame(material, frame);
        return material;
      }),
    [atlas, lighting],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  // (The island's lake, whichever map you are on: this stays mounted while you are indoors.)
  const isOpen = useMemo(
    () => openLake(state.maps.get(ISLAND_MAP) ?? state.world, ISLAND_CONFIG.map.tileSizePx),
    [state],
  );
  const marks = useRef<SkateMark[]>([]);
  /** Where each skater last left a mark. */
  const lastMark = useRef(new Map<Player, { x: number; y: number }>());
  const meshes = useRef<(Mesh | null)[]>([]);

  useFrame((_, deltaSeconds) => {
    const island = onIsland(state);
    if (!state.lakeIce.frozen) {
      marks.current = [];
      lastMark.current.clear();
    }
    for (const mark of marks.current) mark.age += deltaSeconds;
    marks.current = marks.current.filter((mark) => mark.age < settings.markFadeSeconds);
    const skaters: Player[] = state.villagers.filter((v) => v.skate && !v.hidden);
    if (island && state.player.skate) skaters.push(state.player);
    for (const body of lastMark.current.keys()) {
      if (!skaters.includes(body)) lastMark.current.delete(body);
    }
    for (const body of skaters) {
      const last = lastMark.current.get(body);
      if (!last) {
        lastMark.current.set(body, { x: body.x, y: body.y });
        continue;
      }
      const dx = body.x - last.x;
      const dy = body.y - last.y;
      if (Math.hypot(dx, dy) < settings.markEveryPx) continue;
      // (Not on the beach at its edge, stepping on or off.)
      if (isOpen(body.x, body.y)) marks.current.push(skateMark(body.x, body.y, dx, dy));
      lastMark.current.set(body, { x: body.x, y: body.y });
      if (marks.current.length > settings.marks) marks.current.shift();
    }
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const mark = marks.current[i];
      const frame = mark
        ? printFrame(mark.age, settings.markFadeSeconds, SKATE_MARK_FRAME_COUNT)
        : null;
      mesh.visible = island && mark !== undefined && frame !== null;
      if (!mark || frame === null) return;
      const size = frames.get(mark.way);
      const geometry = geometries.get(mark.way);
      if (!size || !geometry) return;
      mesh.geometry = geometry;
      mesh.material = materials[frame] ?? materials[0] ?? mesh.material;
      placeTopLeft(
        mesh,
        size,
        mark.x - Math.floor(size.width / 2),
        mark.y - Math.floor(size.height / 2),
        SEASON_GROUND_Z,
      );
    });
  });

  return (
    <group>
      {Array.from({ length: settings.marks }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometries.get('across')}
          material={materials[0]}
          visible={false}
        />
      ))}
    </group>
  );
}
