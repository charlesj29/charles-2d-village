// Seeing their way home: out after dark, a villager carries a small lantern. Not while at their
// work or sitting down (the campfire, the bench and the dock have their own light, or their hands
// are full), nor with the washing basket in their arms. Pure; render/VillagerLanterns draws it.
import type { Villager } from '../entities/villager';

type Carrier = Pick<Villager, 'hidden' | 'atErrand' | 'sitting' | 'carrying' | 'activity'>;

export function carriesLantern(villager: Carrier, dark: boolean): boolean {
  return (
    dark &&
    !villager.hidden &&
    !villager.atErrand &&
    villager.sitting === null &&
    !villager.carrying &&
    villager.activity !== 'laundry'
  );
}
