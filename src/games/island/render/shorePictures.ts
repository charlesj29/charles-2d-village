// The shore finds' pictures for the journal's Shore page (a page over the game, which can't reach
// the art itself): each painted once into a small image, as a data URL. Called by IslandGame.
import { paintShoreFindSprites, shoreFindKey } from '../assets/paintShoreFinds';
import { SHORE_FIND_IDS, type ShoreFindId } from '../core/content/shore';
import { pictureUrl } from './fishPictures';

export function shorePictures(): Readonly<Record<ShoreFindId, string>> {
  const sprites = new Map(paintShoreFindSprites().map((sprite) => [sprite.key, sprite.frames[0]]));
  return Object.fromEntries(
    SHORE_FIND_IDS.map((id) => {
      const picture = sprites.get(shoreFindKey(id));
      return [id, picture ? pictureUrl(picture) : ''];
    }),
  ) as Record<ShoreFindId, string>;
}
