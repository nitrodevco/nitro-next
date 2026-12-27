import { useEffect, useRef } from 'react';

import { useLatest } from './useLatest';

const HOLD_INITIAL_DELAY_MS = 400;
const HOLD_REPEAT_INTERVAL_MS = 60;

/**
 * Press-and-hold repeat for a scrollbar arrow: `callback` on the press, then repeatedly after a
 * delay until release. Pixi's `pointerupoutside` ends a hold that drifted off the arrow, so no
 * `window` listener is needed.
 */
export const useHoldToRepeat = (callback: () => void) => {
    const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);
    const callbackRef = useLatest(callback);

    const stop = () => {
        clearTimeout(timeoutRef.current);
        clearInterval(intervalRef.current);
    };

    useEffect(() => stop, []);

    const onPointerDown = () => {
        callbackRef.current();
        timeoutRef.current = setTimeout(() => {
            intervalRef.current = setInterval(() => callbackRef.current(), HOLD_REPEAT_INTERVAL_MS);
        }, HOLD_INITIAL_DELAY_MS);
    };

    return { onPointerDown, onPointerUp: stop, onPointerUpOutside: stop };
};
