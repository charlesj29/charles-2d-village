// The portfolio without the island: a second, small public entry. The app loads it with its first
// script (no Three.js, no world), so a direct link shows its page while the island is still on its
// way, and visitors whose browser can't draw the island still get everything.
// Keep it light: nothing here may import the game itself.
export { closeResume, openPortfolioFromLink } from './linkStart';
export { PortfolioLayer } from './ui/PortfolioLayer';
export { ResumePages } from './ui/ResumePages';
