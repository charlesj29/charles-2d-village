// The ground the island's days need clear: where the kids play, the picnic is laid, the harvest table
// and the merchant's stall go up, tea is served, puddles form, the village gathers and people have
// errands (and the path lanterns stand). The meadows keep off it. Read off the game's state once it
// is set up.
import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { Errand } from '../entities/villager';
import { BLANKET_TILES } from '../systems/picnic';
import { dayOutTiles } from '../systems/dayOutPlaces';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

/** Kept clear round each of these places (tiles). */
const ROUND = 1;

export function eventGround(state: Omit<GameState, 'forestLife'>): Set<number> {
  const world = state.maps.get(ISLAND_MAP) ?? state.world;
  const ground = new Set<number>(state.playmates?.playground ?? []);
  for (const puddle of state.puddles) ground.add(puddle);
  for (const { grass } of state.pathLanterns) {
    for (const { x, y } of grass) ground.add(toIndex(world, x, y));
  }
  const clear = ({ x, y }: TilePoint, size = 1): void => {
    for (let ty = y - ROUND; ty < y + size + ROUND; ty++) {
      for (let tx = x - ROUND; tx < x + size + ROUND; tx++) {
        if (isInBounds(world, tx, ty)) ground.add(toIndex(world, tx, ty));
      }
    }
  };
  for (const tile of dayOutTiles(state.daysOut.places)) clear(tile);
  const goals = (errands: readonly (Errand | null)[]): void =>
    errands.forEach((errand) => errand && clear(errand.goal));

  if (state.picnic) clear(state.picnic.blanket, BLANKET_TILES);
  if (state.picnic?.second) clear(state.picnic.second, BLANKET_TILES);
  const { harvest, merchant, routinePlaces: places } = state;
  if (harvest.place) {
    [...harvest.place.table, ...harvest.place.benches].forEach((tile) => clear(tile));
    goals([...harvest.place.seats, ...harvest.place.ends]);
  }
  if (merchant.plan) {
    merchant.plan.stall.tiles.forEach((tile) => clear(tile));
    goals([merchant.plan.stall.counter, ...merchant.plan.stall.fronts, merchant.plan.landing]);
  }
  for (const spot of [places.stall, places.well, places.dockWait, ...places.gather]) {
    if (spot) clear(spot.tile);
  }
  goals(places.campfireSeats);
  goals(state.visitorPlan?.sights ?? []);
  if (state.festivalTree) clear(state.festivalTree);
  return ground;
}
