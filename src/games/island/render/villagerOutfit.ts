// What a villager has on just now: their own outfit, their winter coat, or out in the rain their raincoat
// (where they have one). For their sprite on the island, and their face beside what they say.
import {
  hasRaincoat,
  hasWinterCoat,
  villagerCoatKey,
  villagerRaincoatKey,
  villagerSpriteKey,
} from '../assets/paintPlayer';
import { ISLAND_CONFIG } from '../core/config';
import type { Direction } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import { snowingSeason, type GameState } from '../core/game/gameState';
import { wearsRaincoat, wearsWinterCoat } from '../core/systems/rainyDay';

export function villagerOutfitKey(state: GameState, villager: Villager, facing: Direction): string {
  const { look } = villager;
  if (hasWinterCoat(look) && wearsWinterCoat(villager, snowingSeason(state, ISLAND_CONFIG))) {
    return villagerCoatKey(look, facing);
  }
  const raining = state.weather.intensity >= ISLAND_CONFIG.rainyDay.shelterAt;
  return hasRaincoat(look) && wearsRaincoat(villager, raining)
    ? villagerRaincoatKey(look, facing)
    : villagerSpriteKey(look, facing);
}
