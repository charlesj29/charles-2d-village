import type { JSX } from 'react';
import { headingAngle } from '../core/systems/compass';

/** A small pixel arrow, pointing right as drawn, turned the way something lies. */
export function HeadingArrow({ heading }: { readonly heading: string }): JSX.Element {
  return (
    <svg
      className="coming-up-arrow"
      viewBox="0 0 9 9"
      aria-hidden="true"
      style={{ transform: `rotate(${String(headingAngle(heading))}deg)` }}
    >
      <path d="M0 3h4V0l5 4.5L4 9V6H0z" fill="currentColor" />
    </svg>
  );
}
