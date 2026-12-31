// The words of the little note under the clock: what's on now, or what's next and when. Short, so
// it fits on a phone (what it says comes from systems/comingUp.ts).
import type { ComingUp, HappeningId } from '../systems/comingUp';
import { noticeTime } from './notices';

export const HAPPENINGS: Readonly<Record<HappeningId, string>> = {
  festival: 'Festival on the plaza',
  campfire: 'Campfire on the beach',
  well: 'Evening round the well',
  newYear: 'New Year fireworks',
  lanterns: 'Lanterns on the lake',
  inn: 'Music night at the inn',
  boat: 'Boat at the dock',
  merchant: 'Merchant in the village',
  picnic: 'Picnic under the trees',
  harvest: 'Harvest table',
  skating: 'Skating on the lake',
  meteors: 'Shooting stars',
  northernLights: 'Northern lights',
  glowingSea: 'Glowing waves',
};

const NOW = 'Now';
/** Rained (or snowed) off for the moment. */
const WAITING = 'When it clears';

/** "Now", "When it clears" or "4:15 PM" (rounded like the notice board's times). */
export function comingUpWhen(up: ComingUp): string {
  if (up.state === 'on') return NOW;
  return up.state === 'waiting' ? WAITING : noticeTime(up.at);
}
