// The moments' pictures for the journal's Moments page (a page over the game, which can't reach the
// art itself): each painted once into a small image, as a data URL. Called by IslandGame.
import { paintMomentIcons } from '../assets/paintMomentIcons';
import { MOMENT_IDS, type MomentId } from '../core/content/moments';
import { pictureUrl } from './fishPictures';

export function momentPictures(): Readonly<Record<MomentId, string>> {
  const icons = paintMomentIcons();
  return Object.fromEntries(MOMENT_IDS.map((id) => [id, pictureUrl(icons[id])])) as Record<
    MomentId,
    string
  >;
}
