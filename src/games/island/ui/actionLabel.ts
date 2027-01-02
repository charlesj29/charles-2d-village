// What the interact button would do right now, as a word under it.
import { ISLAND_CONFIG } from '../core/config';
import { favourThing } from '../core/game/favourRound';
import { seasonOf, type GameState } from '../core/game/gameState';
import { applesRipe } from '../core/game/orchardLife';
import { isLookoutSeat, isSoakSeat } from '../core/systems/seat';
import { seasonShown } from '../core/systems/seasons';

/** Things you read rather than look at. */
const READABLE = new Set(['sign', 'mailbox']);

/** What pressing the button would do right now (null: nothing in reach). */
export function actionLabel(game: GameState): string | null {
  const { dialog, player, interactTarget } = game;
  if (dialog) return dialog.page < dialog.pages.length - 1 ? 'Next' : 'Close';
  if (player.sitting?.climb) return player.sitting.climb.onTop ? 'Climb down' : null;
  if (player.sitting) return player.sitting.soaking ? 'Get out' : 'Stand';
  if (game.fishing.line) return game.fishing.line.phase === 'bite' ? 'Reel in!' : 'Reel in';
  if (!interactTarget) return null;
  if (interactTarget.kind === 'villager') return 'Talk';
  if (interactTarget.kind === 'pet' || interactTarget.kind === 'animal') return 'Pet';
  if (interactTarget.kind === 'crumbs') return 'Feed';
  if (interactTarget.kind === 'wares') return 'Look';
  if (interactTarget.kind === 'water') return 'Fish';
  if (interactTarget.kind === 'find') return 'Pick up';
  if (interactTarget.kind === 'picnic' || interactTarget.kind === 'harvest') return 'Sit';
  if (interactTarget.kind === 'ground') return 'Sit';
  if (interactTarget.kind === 'patch') return 'Pick';
  if (interactTarget.kind === 'easel') return 'Look';
  if (interactTarget.kind === 'cocoa') return 'Cocoa';
  const favour = favourThing(game, interactTarget.object, ISLAND_CONFIG);
  if (favour) return favour.kind === 'take' ? 'Take' : 'Knock';
  if (interactTarget.sit) {
    if (isLookoutSeat(interactTarget.object)) return 'Climb up';
    return isSoakSeat(interactTarget.object) ? 'Soak' : 'Sit';
  }
  if (interactTarget.panel) return 'Look';
  if (interactTarget.sleep) return 'Sleep';
  if (interactTarget.leadsTo) return 'Go up';
  if (interactTarget.tea) return 'Make tea';
  if (interactTarget.apple && applesRipe(seasonShown(seasonOf(game, ISLAND_CONFIG)))) return 'Pick';
  return READABLE.has(interactTarget.object.kind) ? 'Read' : 'Look';
}
