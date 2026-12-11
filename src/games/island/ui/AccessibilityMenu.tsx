import { useEffect, useRef, useState, type JSX, type KeyboardEvent, type MouseEvent } from 'react';
import { TEXT_SIZES, useIslandUiStore, type TextSize } from '../state';
import { readSettings, storeSettings } from './accessibilityStorage';
import './islandUi.css';

const SIZE_LABELS: Readonly<Record<TextSize, string>> = {
  normal: 'Normal',
  large: 'Large',
  larger: 'Larger',
};

/** A figure with open arms, the usual sign for accessibility, as 1-px rectangles. */
function AccessibilityIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges" fill="currentColor">
      <path d="M7 1h2v2H7zM2 4h12v2H2zM6 6h4v3H6zM5 9h2v2H5zM9 9h2v2H9zM4 11h2v3H4zM10 11h2v3h-2z" />
    </svg>
  );
}

function remember(): void {
  const { reduceMotion, textSize } = useIslandUiStore.getState();
  storeSettings({ reduceMotion, textSize });
}

/**
 * Top-left button that opens a small panel: reduce motion (calmer rain and snow, no lightning
 * flashes, no blinking) and the message box's text size. Remembered for the next visit; reduce
 * motion starts as the device asks. Keys pressed in the panel stay in it (Space ticks the box,
 * Escape closes it), not walking or talking in the game.
 */
export function AccessibilityMenu(): JSX.Element {
  const reduceMotion = useIslandUiStore((state) => state.reduceMotion);
  const textSize = useIslandUiStore((state) => state.textSize);
  const [isOpen, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const settings = readSettings();
    const store = useIslandUiStore.getState();
    store.setReduceMotion(settings.reduceMotion);
    store.setTextSize(settings.textSize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent): void => {
      if (event.target instanceof Node && wrapRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  const toggle = (event: MouseEvent<HTMLButtonElement>): void => {
    // (Keyboard focus goes back to the game unless the panel opens.)
    if (isOpen) event.currentTarget.blur();
    setOpen((open) => !open);
  };
  const keepKeys = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!isOpen) return;
    event.stopPropagation();
    if (event.key !== 'Escape') return;
    setOpen(false);
    buttonRef.current?.blur();
  };
  const setMotion = (on: boolean): void => {
    useIslandUiStore.getState().setReduceMotion(on);
    remember();
  };
  const setSize = (size: TextSize): void => {
    useIslandUiStore.getState().setTextSize(size);
    remember();
  };

  return (
    <div ref={wrapRef} className="island-a11y" onKeyDown={keepKeys} onKeyUp={keepKeys}>
      <button
        ref={buttonRef}
        type="button"
        className="island-hud-button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Accessibility"
        title="Accessibility"
      >
        <AccessibilityIcon />
      </button>
      {isOpen && (
        <div className="island-a11y-panel" role="dialog" aria-label="Accessibility">
          <label className="island-a11y-row">
            <input
              type="checkbox"
              checked={reduceMotion}
              onChange={(event) => setMotion(event.currentTarget.checked)}
            />
            <span>
              Reduce motion
              <small>Calmer rain and snow, no lightning flashes</small>
            </span>
          </label>
          <div className="island-a11y-sizes" role="group" aria-label="Text size">
            <span>Text size</span>
            <div>
              {TEXT_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`island-a11y-size is-${size}`}
                  aria-pressed={textSize === size}
                  aria-label={SIZE_LABELS[size]}
                  title={SIZE_LABELS[size]}
                  onClick={() => setSize(size)}
                >
                  A
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
