// Pictures for the favours' notes and the journal's Friends page (over the game, which can't reach the
// art itself): the things you carry, and everybody's face, as data URLs. Called by IslandGame.
import { createPixelCanvas, getPixel, setPixel } from '@/shared/render/pixelCanvas';
import { paintFavourItem } from '../assets/paintFavourItems';
import { paintVillagerFront } from '../assets/paintPlayer';
import { FAVOUR_ITEMS, type FavourItem, type NeighbourlyRole } from '../core/content/favours';
import { NEIGHBOURLY_ROLES } from '../core/content/neighbourly';
import type { GameState } from '../core/game/gameState';
import { pictureUrl } from './fishPictures';

export function favourPictures(): Readonly<Record<FavourItem, string>> {
  return Object.fromEntries(
    FAVOUR_ITEMS.map((item) => [item, pictureUrl(paintFavourItem(item))]),
  ) as Record<FavourItem, string>;
}

/** Head and shoulders: this many rows of a villager, from the top. */
const FACE_ROWS = 18;

function faceOf(look: number): string {
  const figure = paintVillagerFront(look);
  if (!figure) return '';
  const face = createPixelCanvas(figure.width, FACE_ROWS);
  for (let y = 0; y < FACE_ROWS; y++) {
    for (let x = 0; x < figure.width; x++) setPixel(face, x, y, getPixel(figure, x, y));
  }
  return pictureUrl(face);
}

/** Everybody who lives on this island (nobody: no picture). */
export function villagerFaces(game: GameState | null): Readonly<Record<NeighbourlyRole, string>> {
  const people = game ? [...game.villagers, ...(game.inn.shift ? [game.inn.shift.body] : [])] : [];
  return Object.fromEntries(
    NEIGHBOURLY_ROLES.map((role) => {
      const look = people.find((v) => v.role === role)?.look;
      return [role, look === undefined ? '' : faceOf(look)];
    }),
  ) as Record<NeighbourlyRole, string>;
}
