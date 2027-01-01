import type { JSX } from 'react';
import { RouterProvider } from 'react-router/dom';
import { PortfolioLayer } from '@/games/island/portfolio';
import { router } from './router';

export function App(): JSX.Element {
  return (
    <>
      <RouterProvider router={router} />
      {/* Last, so it covers the island and its buttons while open. */}
      <PortfolioLayer />
    </>
  );
}
