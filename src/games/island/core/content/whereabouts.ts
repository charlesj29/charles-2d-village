// Helping you find somebody you don't know yet: who they are in a few words, and what they are near.
// For the favour's note under the clock ("The tea house host, by the tea house").
import type { ObjectKind } from '../world/objects';
import type { FetchItem, NeighbourlyRole } from './favours';

/** Who they are, for somebody who has only heard the name. */
export const WHO_THEY_ARE: Readonly<Record<NeighbourlyRole, string>> = {
  keeper: 'The village keeper',
  baker: 'The baker',
  rancher: 'The farmer',
  postman: 'The postman',
  owl: 'The angler',
  lumberjack: 'The lumberjack',
  mother: 'Mum of one of the kids',
  father: 'The carpenter',
  grandmother: 'The granny who knits',
  gardener: 'The gardener',
  teaHost: 'The tea house host',
  innkeeper: 'The innkeeper',
};

/** Things big enough to find somebody by. */
export const LANDMARKS: Partial<Readonly<Record<ObjectKind, string>>> = {
  well: 'by the well',
  market_stall: 'at the market stall',
  cabin: 'by your cottage',
  studio: 'by the workspace',
  house_bakery: 'by the bakery',
  house_stone: 'by the stone house',
  house_log: 'by the log house',
  house_thatch: 'by the thatched house',
  woodcutter_cabin: "by the lumberjack's cabin",
  farmhouse: 'by the farmhouse',
  post_office: 'by the post office',
  tea_house: 'by the tea house',
  inn: 'by the inn',
  field_shelter: 'by the animal shed',
  chicken_coop: 'by the hen house',
  windmill: 'by the windmill',
  tree_apple: 'in the orchard',
  hot_spring: 'by the hot spring',
  campfire: 'on the beach',
  footbridge: 'by the bridge',
  lookout_up: 'by the lookout',
  lookout_left: 'by the lookout',
  lookout_right: 'by the lookout',
  lighthouse: 'by the lighthouse',
};
export const BY_THE_DOCK = 'by the dock';

/** Where to get what somebody would like fetched. */
export const WHERE_TO_GET: Readonly<Record<FetchItem, string>> = {
  apple: 'In the orchard',
  bun: 'On the counter in the bakery',
  shell: 'On the beach',
  fish: 'From the dock',
};
