import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer } from 'pixi.js';
import { RefObject, useEffect } from 'react';

import { ClientPointToStage } from '../utils/GetPixelRatio';
import { useLatest } from './useLatest';

/**
 * Calls `callback` on any press outside `ref`'s container (Flash's `WME_CLICK_AWAY`). Every popup
 * shares one canvas, so the test is geometric: the `pointerdown` position in stage space against
 * `getBounds()`.
 */
export const useOutsideClick = <T extends PixiContainer>(ref: RefObject<T | null>, callback: () => void, enabled: boolean = true) => {
    // A ref, so the `window` listener is not re-added on every render (and dropped mid-press) for an
    // inline `callback`.
    const callbackRef = useLatest(callback);

    useEffect(() => {
        if (!enabled) return;

        const onPointerDown = (event: PointerEvent) => {
            const container = ref.current;
            const canvas = GetRenderer().canvas;

            if (!container || !canvas) return;

            const point = ClientPointToStage(canvas, event.clientX, event.clientY);

            if (container.getBounds().containsPoint(point.x, point.y)) return;

            callbackRef.current();
        };

        window.addEventListener('pointerdown', onPointerDown);

        return () => window.removeEventListener('pointerdown', onPointerDown);
    }, [ ref, enabled ]);
};
