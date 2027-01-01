// The little tag on the message box: who is talking, or what you've just got hold of.
import type { VillagerRole } from '../entities/villager';

export const SPEAKER_NAMES: Readonly<Record<VillagerRole, string>> = {
  keeper: 'The Keeper',
  owl: 'The Angler',
  baker: 'The Baker',
  rancher: 'Old Tom',
  postman: 'The Postman',
  lumberjack: 'The Lumberjack',
  visitor: 'The Visitor',
  merchant: 'The Merchant',
  innkeeper: 'The Innkeeper',
};

/** Something off the line or the beach: a kind new to your journal, or one you know. */
export const ITEM_TAGS = {
  catch: { isNew: 'New catch!', known: 'Caught!' },
  find: { isNew: 'New find!', known: 'Found!' },
} as const;
