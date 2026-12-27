/**
 * Which click of a run a press is, as Flash's `doubleClick` counts it: by the OS's double-click time
 * and distance, counted when presses happen, not when handled. A mouse `mousedown`'s `detail` is
 * that count; a finger press is timed against `DOUBLE_CLICK_MS`.
 */
import type { FederatedPointerEvent } from 'pixi.js';

/** The Windows default, which Flash Player follows. */
export const DOUBLE_CLICK_MS = 500;

/** Timed by its stamp at `pointerdown`, replaced by the OS's count once `mousedown` comes. */
let pressCount = 0;
let lastPressStamp = -Infinity;
/** Waits for the latest mouse press's `mousedown`, sent right after its `pointerdown`. */
let pending: ((count: number) => void) | null = null;

if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', (event) => {
        pressCount = ((event.timeStamp - lastPressStamp) <= DOUBLE_CLICK_MS) ? (pressCount + 1) : 1;
        lastPressStamp = event.timeStamp;
        pending = null;
    }, true);
    window.addEventListener('mousedown', (event) => {
        if (event.detail > 0) pressCount = event.detail;

        const counted = pending;

        pending = null;
        counted?.(pressCount);
    }, true);
    // A prevented `pointerdown` gets no `mousedown`, so its timed count stands.
    window.addEventListener('pointerdown', (event) => {
        if (!event.defaultPrevented) return;

        const counted = pending;

        pending = null;
        counted?.(pressCount);
    });
}

/** Whether the released click is the second of a pair (`WME_DOUBLE_CLICK`). */
export const isDoubleClick = (): boolean => ((pressCount % 2) === 0);

/**
 * Calls `counted` once the count is known: for a mouse press, just after `pointerdown` returns;
 * otherwise at once.
 */
export const whenPressCounted = (event: FederatedPointerEvent, counted: (count: number) => void): void => {
    if (event.pointerType === 'mouse') pending = counted;
    else counted(pressCount);
};
