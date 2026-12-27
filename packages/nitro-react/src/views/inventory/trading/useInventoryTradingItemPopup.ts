/**
 * Which trade slot's popup is showing (`ItemPopupCtrl`). Hovering a slot shows it at once; leaving
 * starts a short hide timer, so moving to the next slot swaps the popup rather than closing and
 * reopening it.
 */
import { Container as PixiContainer } from 'pixi.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getGlobalRect } from '#base/theme';

import { InventoryTradingItemPopupAnchor } from './InventoryTradingItemPopup';

const CLOSE_DELAY_MS = 100;

/** Which slot the popup is showing for, and where that slot is. */
export interface InventoryTradingItemPopupTarget<T> {
    item: T;
    anchor: InventoryTradingItemPopupAnchor;
}

export const useInventoryTradingItemPopup = <T>() => {
    const [ target, setTarget ] = useState<InventoryTradingItemPopupTarget<T> | undefined>(undefined);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const clearTimer = useCallback(() => {
        if (hideTimer.current !== undefined) clearTimeout(hideTimer.current);

        hideTimer.current = undefined;
    }, []);

    /** Resets the hide timer and shows the popup at once. */
    const show = useCallback((item: T, node: PixiContainer) => {
        clearTimer();
        setTarget({ item, anchor: getGlobalRect(node) });
    }, [ clearTimer ]);

    const hideDelayed = useCallback(() => {
        clearTimer();

        hideTimer.current = setTimeout(() => {
            hideTimer.current = undefined;
            setTarget(undefined);
        }, CLOSE_DELAY_MS);
    }, [ clearTimer ]);

    /** Hides at once, leaving no timer running. */
    const hide = useCallback(() => {
        clearTimer();
        setTarget(undefined);
    }, [ clearTimer ]);

    useEffect(() => clearTimer, [ clearTimer ]);

    return { target, show, hideDelayed, hide };
};
