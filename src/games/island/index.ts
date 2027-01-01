// Public API of the island game. Pages and the app shell may import only from
// this file (enforced by ESLint), so internals can change freely.
export { parseOpenLink, type OpenLink } from './core/content/openLinks';
export { IslandGame, type IslandGameProps } from './IslandGame';
