import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import type { OutputBundle, OutputChunk } from 'rolldown';
import { defineConfig } from 'vitest/config';
import { personJsonLd, portfolioHtml } from './src/games/island/core/content/portfolioHtml.ts';
import { earlyLoadingScript } from './src/pages/loadingScreenHtml.ts';

/**
 * Writes the portfolio into index.html (placeholders <!-- portfolio:html -->
 * and <!-- portfolio:jsonld -->), so search engines and visitors without
 * JavaScript can read it. The content stays in one file (portfolio.ts).
 */
function portfolioInHtml(): Plugin {
  return {
    name: 'portfolio-in-html',
    transformIndexHtml: (html) =>
      html
        .replace('<!-- portfolio:html -->', portfolioHtml())
        .replace(
          '<!-- portfolio:jsonld -->',
          `<script type="application/ld+json">${personJsonLd()}</script>`,
        ),
  };
}

/**
 * The loading screen in index.html itself, so it shows with the first paint instead of once the
 * first script has downloaded and run (React then swaps in its own copy).
 */
function loadingScreenInHtml(): Plugin {
  return {
    name: 'loading-screen-in-html',
    // (Not on the dev server: its CSS arrives with the scripts, so the screen would flash unstyled.)
    apply: 'build',
    transformIndexHtml: (html) => {
      if (!html.includes('<div id="root"></div>'))
        throw new Error('loading-screen-in-html: no root');
      return html.replace('<div id="root"></div>', `<div id="root"></div>${earlyLoadingScript()}`);
    },
  };
}

/** The page that holds the game (loaded lazily by the router). */
const WORLD_PAGE = '/src/pages/WorldPage.tsx';

/**
 * The game's files are fetched by the router only once the first script has run. Naming them in
 * index.html (modulepreload, and a style preload for its CSS) lets the browser fetch them right
 * away, alongside the first script, instead of one after the other.
 */
function preloadWorld(): Plugin {
  let base = '/';
  return {
    name: 'preload-world',
    configResolved: (config) => {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler: (html, context) => {
        const bundle = context.bundle as OutputBundle | undefined;
        if (!bundle) return html; // (the dev server serves modules one by one)
        const chunks = Object.values(bundle).filter((c): c is OutputChunk => c.type === 'chunk');
        const byFile = new Map(chunks.map((c) => [c.fileName, c]));
        const entry = chunks.find((c) => c.isEntry);
        const world = chunks.find((c) =>
          c.facadeModuleId?.replaceAll('\\', '/').endsWith(WORLD_PAGE),
        );
        if (!entry || !world)
          throw new Error('preload-world: the entry or the world chunk is missing');
        // The first script opens the portfolio for direct links, so it must not wait for Three.js (nor
        // may the two files need each other: the site would then not start at all).
        const first = new Set<string>();
        const collect = (file: string): void => {
          if (first.has(file)) return;
          first.add(file);
          byFile.get(file)?.imports.forEach(collect);
        };
        collect(entry.fileName);
        if ([...first].some((file) => byFile.get(file)?.name === 'three'))
          throw new Error('preload-world: the first script needs the Three.js file');
        // The world chunk and what it imports, less what the first script brings anyway.
        const loaded = new Set([entry.fileName, ...entry.imports]);
        const files: string[] = [];
        const visit = (file: string): void => {
          if (loaded.has(file) || files.includes(file)) return;
          files.push(file);
          byFile.get(file)?.imports.forEach(visit);
        };
        visit(world.fileName);
        const css = files.flatMap((file) => [
          ...(byFile.get(file)?.viteMetadata?.importedCss ?? []),
        ]);
        const links = [
          ...files.map(
            (file) =>
              `<link rel="modulepreload" fetchpriority="low" crossorigin href="${base}${file}">`,
          ),
          ...css.map(
            (file) =>
              `<link rel="preload" as="style" fetchpriority="low" crossorigin href="${base}${file}">`,
          ),
        ];
        return html.replace('</head>', `    ${links.join('\n    ')}\n  </head>`);
      },
    },
  };
}

/**
 * Where the site lives, set by the deploy workflow: BASE_PATH is the address
 * prefix (e.g. "/slow-living/" on GitHub Pages), SITE_URL the full address.
 * Both default to the site root, so local dev and builds are unchanged.
 */
const BASE_PATH = process.env.BASE_PATH ?? '/';
const SITE_URL = process.env.SITE_URL ?? '';

/**
 * Link previews (WhatsApp, LinkedIn, ...) need full addresses: with SITE_URL
 * set, the preview image becomes absolute and the page gets its og:url.
 */
function absolutePreviewUrls(): Plugin {
  return {
    name: 'absolute-preview-urls',
    transformIndexHtml: (html) => {
      if (!SITE_URL) return html;
      const site = SITE_URL.endsWith('/') ? SITE_URL : `${SITE_URL}/`;
      return (
        html
          // Vite may already have put the base in front of the path: match either form.
          .replace(/content="[^"]*og-image\.jpg"/, `content="${site}og-image.jpg"`)
          .replace(
            '<meta property="og:type" content="website" />',
            `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${site}" />`,
          )
      );
    },
  };
}

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    react(),
    portfolioInHtml(),
    absolutePreviewUrls(),
    loadingScreenInHtml(),
    preloadWorld(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Three.js alone exceeds Vite's 500 kB default. The game's files are lazy-loaded
    // (after the loading screen), so a larger limit is acceptable; see docs/DECISIONS.md.
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // (Only the packages named: otherwise a group also takes in what they use, and React
          // would land in Three.js's file, which the loading screen would then wait for.)
          includeDependenciesRecursively: false,
          groups: [
            // React on its own too: the first script and Three.js's file both use it, and if it
            // lived in the first script (which names the game's files, so changes with every
            // deploy), Three.js's file would change with it.
            // (With zustand and its helper: the portfolio opens with the first script, and its state
            // lives there. Nothing in this file may need Three.js's, or the two wait for each other.)
            {
              name: 'react',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler|zustand|use-sync-external-store)[\\/]/,
            },
            // Three.js and React Three Fiber (with the packages they use) change only when
            // they're upgraded: in a file of their own, a returning visitor keeps them cached
            // across deploys of the game.
            {
              name: 'three',
              test: /[\\/]node_modules[\\/](three|@react-three|its-fine|react-use-measure|suspend-react|@babel[\\/]runtime)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    environment: 'node',
    // Some tests run ESLint or simulate minutes of game time; give them room on slow machines (CI).
    testTimeout: 30000,
  },
});
