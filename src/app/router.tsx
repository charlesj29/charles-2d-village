import { createBrowserRouter } from 'react-router';
import { NoGraphicsPage, RouteErrorPage } from '@/pages/BackupPage';
import { RedirectToIslandPage } from '@/pages/RedirectToIslandPage';
import { RouteLoadingPage } from '@/pages/RouteLoadingPage';
import { canDrawWebGl } from '@/shared/render/webglSupport';

/** The site may live under a prefix (GitHub Pages: "/<repo>/"); routes are relative to it. */
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export const router = createBrowserRouter(
  [
    {
      path: '/',
      ErrorBoundary: RouteErrorPage,
      // Rendered while the world (and Three.js) downloads on first load.
      HydrateFallback: RouteLoadingPage,
      children: [
        {
          // The site opens straight into the world, full screen.
          index: true,
          lazy: async () => {
            if (!canDrawWebGl()) return { Component: NoGraphicsPage };
            const { WorldPage } = await import('@/pages/WorldPage');
            return { Component: WorldPage };
          },
        },
        { path: '*', Component: RedirectToIslandPage },
      ],
    },
  ],
  { basename },
);
