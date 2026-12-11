// The catches' pictures for the fish journal (a page over the game, which can't reach the art
// itself): each painted once into a small image, as a data URL. Called by IslandGame.
import type { PixelCanvas } from '@/shared/render/pixelCanvas';
import { catchKey, paintFishSprites } from '../assets/paintFish';
import { FISH_IDS, type FishId } from '../core/content/fish';

/** A painted picture as an image URL (for pages over the game). */
export function pictureUrl(picture: PixelCanvas): string {
  const canvas = document.createElement('canvas');
  canvas.width = picture.width;
  canvas.height = picture.height;
  const g = canvas.getContext('2d');
  if (!g) return '';
  const image = g.createImageData(picture.width, picture.height);
  image.data.set(picture.data);
  g.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export function fishPictures(): Readonly<Record<FishId, string>> {
  const sprites = new Map(paintFishSprites().map((sprite) => [sprite.key, sprite.frames[0]]));
  return Object.fromEntries(
    FISH_IDS.map((id) => {
      const picture = sprites.get(catchKey(id));
      return [id, picture ? pictureUrl(picture) : ''];
    }),
  ) as Record<FishId, string>;
}
