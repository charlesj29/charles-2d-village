import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type JSX } from 'react';
import type { Group } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import type { Direction } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import { CharacterSprite } from './CharacterSprite';
import type { LightingUniforms } from './lighting';
import { sunkInSea } from './swimming';
import { villagerOutfitKey } from './villagerOutfit';

interface VillagerSpritesProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function VillagerSprite({
  villager,
  ...props
}: VillagerSpritesProps & { readonly villager: Villager }): JSX.Element {
  const { state } = props;
  const keyFor = useMemo(
    () => (facing: Direction) => villagerOutfitKey(state, villager, facing),
    [villager, state],
  );
  const sunkPx = useMemo(() => () => sunkInSea(state, villager), [state, villager]);
  const groupRef = useRef<Group>(null);
  // Indoors: not drawn (nor their shadow); nor on the way out of the door (that is `HomeDoors`').
  useFrame(() => {
    const through = state.doorways.passing.has(villager);
    if (groupRef.current) groupRef.current.visible = !villager.hidden && !through;
  });
  return (
    <group ref={groupRef}>
      <CharacterSprite body={villager} spriteKeyFor={keyFor} sunkPx={sunkPx} {...props} />
    </group>
  );
}

/** Every villager, each in their own outfit. */
export function VillagerSprites(props: VillagerSpritesProps): JSX.Element {
  return (
    <>
      {props.state.villagers.map((villager) => (
        <VillagerSprite key={villager.id} villager={villager} {...props} />
      ))}
    </>
  );
}
