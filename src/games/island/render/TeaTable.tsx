import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CHORE_KEYS } from '../assets/paintChoreProps';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { teaToday } from '../core/systems/tea';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The stools sit a hair behind whoever sits on them. */
const BEHIND = 0.002;
/** A stool's top, above the middle of its tile (where the sitter's hips are, lifted onto it). */
const STOOL_ABOVE_MIDDLE_PX = 6;
/** A villager's feet are this far below their position (the middle of the tile). */
const FEET_BELOW_MIDDLE_PX = 4;
const TABLE_BELOW_MIDDLE_PX = 2;

interface TeaTableProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Afternoon tea at the host's doorstep: the little table, laid, and the two stools (only while it lasts). */
export function TeaTable({ state, atlas, lighting }: TeaTableProps): JSX.Element {
  const tableFrame = atlas.frame(CHORE_KEYS.teaTable);
  const stoolFrame = atlas.frame(CHORE_KEYS.stool);
  const table = useMemo(() => createSpriteGeometry(tableFrame), [tableFrame]);
  const stool = useMemo(() => createSpriteGeometry(stoolFrame), [stoolFrame]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => table.dispose(), [table]);
  useEffect(() => () => stool.dispose(), [stool]);
  useEffect(() => () => material.dispose(), [material]);
  const tableMesh = useRef<Mesh>(null);
  const stools = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    const tea = teaToday(state.day, state.villagers, state.teaSpots, state.teaHouse);
    const seated = (v: GameState['villagers'][number] | undefined): boolean =>
      v !== undefined && !v.hidden && v.activity === 'tea' && v.atErrand && v.sitting !== null;
    // (The tea house terrace has tables of its own.)
    const laid = tea !== null && !tea.spot.furnished && (seated(tea.host) || seated(tea.guest));
    if (tableMesh.current) tableMesh.current.visible = laid;
    for (const mesh of stools.current) if (mesh) mesh.visible = laid;
    if (!tea || !laid || !tableMesh.current) return;
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const { table: at, left, right } = tea.spot;
    // The table's legs stand just below the middle of its tile, its top at the sitters' laps.
    const tableFootY = (at.y + 0.5) * tile + TABLE_BELOW_MIDDLE_PX;
    tableMesh.current.position.set(
      (at.x + 0.5) * tile,
      worldYFromMapPx(tableFootY) + tableFrame.height / 2,
      standingSpriteZ(tableFootY),
    );
    [left, right].forEach((seat, i) => {
      const mesh = stools.current[i];
      if (!mesh) return;
      // Under the sitter, like Old Tom's milking stool (the sitting sprite is lifted onto it).
      const middleY = (seat.goal.y + 0.5) * tile;
      mesh.position.set(
        (seat.goal.x + 0.5) * tile,
        worldYFromMapPx(middleY - STOOL_ABOVE_MIDDLE_PX) - stoolFrame.height / 2,
        standingSpriteZ(middleY + FEET_BELOW_MIDDLE_PX) - BEHIND,
      );
    });
  });

  return (
    <group>
      <mesh ref={tableMesh} geometry={table} material={material} visible={false} />
      {[0, 1].map((i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            stools.current[i] = mesh;
          }}
          geometry={stool}
          material={material}
          visible={false}
        />
      ))}
    </group>
  );
}
