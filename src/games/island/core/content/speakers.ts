// The little tag on the message box: who is talking, or what you've just got hold of.
import type { VillagerRole } from '../entities/villager';

export const SPEAKER_NAMES: Readonly<Record<VillagerRole, string>> = {
  keeper: 'Nell the Keeper',
  owl: 'Finn the Angler',
  baker: 'Oscar the Baker',
  rancher: 'Old Tom',
  postman: 'Pip the Postman',
  lumberjack: 'Bram the Lumberjack',
  visitor: 'The Visitor',
  merchant: 'Marco the Merchant',
  innkeeper: 'Greta the Innkeeper',
  mother: 'Rosa',
  father: 'Bruno the Carpenter',
  grandmother: 'Granny May',
  gardener: 'Poppy the Gardener',
  teaHost: 'Hana of the Tea House',
};

/** What their neighbours call them: 'Nell the Keeper' is just Nell. */
export const firstName = (role: VillagerRole): string =>
  SPEAKER_NAMES[role].replace(/ (the|of) .*$/, '');

/** Something off the line or the beach: a kind new to your journal, or one you know. */
export const ITEM_TAGS = {
  catch: { isNew: 'New catch!', known: 'Caught!' },
  find: { isNew: 'New find!', known: 'Found!' },
} as const;
