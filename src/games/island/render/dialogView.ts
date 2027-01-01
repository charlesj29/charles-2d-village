// What the message box shows for the game's open message: the page, whose words they are (a name and
// a face), or the thing you've just caught or found. Pictures come from the sprite atlas, each cut out
// once. Mirrored into the UI store by GameLoop (the UI can't reach the art itself).
import { createPixelCanvas } from '@/shared/render/pixelCanvas';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { catchKey } from '../assets/paintFish';
import { villagerSpriteKey } from '../assets/paintPlayer';
import { shoreFindKey } from '../assets/paintShoreFinds';
import { ITEM_TAGS, SPEAKER_NAMES } from '../core/content/speakers';
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import { ISLAND_MAP } from '../core/game/mapTravel';
import type { DialogPicture, DialogView } from '../state';
import { pictureUrl } from './fishPictures';
import { villagerOutfitKey } from './villagerOutfit';

/** Head and shoulders: this many rows of a villager's sprite. */
const FACE_ROWS = 18;
/** The last row of a beach find is the wet sand under it, left on the beach. */
const SAND_ROWS = 1;

export interface DialogPictures {
  readonly face: (state: GameState, villager: Villager) => DialogPicture;
  readonly caught: (key: string) => DialogPicture;
  readonly found: (key: string) => DialogPicture;
}

export function createDialogPictures(atlas: SpriteAtlas): DialogPictures {
  const cut = new Map<string, DialogPicture>();
  /** The top rows of a sprite (its first frame) as a picture. */
  const picture = (key: string, rowsOf: (height: number) => number): DialogPicture => {
    const known = cut.get(key);
    if (known) return known;
    const { x, y, width, height } = atlas.frame(key);
    const rows = rowsOf(height);
    const canvas = createPixelCanvas(width, rows);
    const { data, width: sheetWidth } = atlas.texture.image;
    for (let row = 0; row < rows; row++) {
      const from = ((y + row) * sheetWidth + x) * 4;
      for (let i = 0; i < width * 4; i++) canvas.data[row * width * 4 + i] = data?.[from + i] ?? 0;
    }
    const made = { url: pictureUrl(canvas), width, height: rows };
    cut.set(key, made);
    return made;
  };
  return {
    // (Indoors the coats hang by the door.)
    face: (state, villager) =>
      picture(
        state.mapId === ISLAND_MAP
          ? villagerOutfitKey(state, villager, 'down')
          : villagerSpriteKey(villager.look, 'down'),
        () => FACE_ROWS,
      ),
    caught: (key) => picture(key, (height) => height),
    found: (key) => picture(key, (height) => height - SAND_ROWS),
  };
}

/** The open message as the box shows it, or null. */
export function dialogView(
  state: GameState,
  pictures: DialogPictures,
  id: number,
): DialogView | null {
  const { dialog } = state;
  const message = dialog?.pages[dialog.page];
  if (!dialog || message === undefined) return null;
  const view = { id, message, page: dialog.page, pages: dialog.pages.length };
  const { from } = dialog;
  switch (from?.kind) {
    case 'villager':
      return {
        ...view,
        look: 'person',
        tag: SPEAKER_NAMES[from.villager.role],
        picture: pictures.face(state, from.villager),
      };
    case 'catch':
      return {
        ...view,
        look: 'item',
        tag: ITEM_TAGS.catch[from.isNew ? 'isNew' : 'known'],
        picture: pictures.caught(catchKey(from.id)),
      };
    case 'find':
      return {
        ...view,
        look: 'item',
        tag: ITEM_TAGS.find[from.isNew ? 'isNew' : 'known'],
        picture: pictures.found(shoreFindKey(from.id)),
      };
    case 'sign':
      return { ...view, look: 'sign', tag: null, picture: null };
    default:
      return { ...view, look: 'plain', tag: null, picture: null };
  }
}
