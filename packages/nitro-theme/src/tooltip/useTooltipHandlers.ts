import { useEffect, useId, useMemo } from 'react';

import { useLatest } from '../hooks/useLatest';
import { PointerHandler } from '../utils/interaction';
import { beginTooltip, endTooltip, TOOLTIP_DELAY_MS, updateTooltipText } from './tooltipStore';

export interface TooltipHandlers {
    onPointerOver?: PointerHandler;
    onPointerOut?: PointerHandler;
}

/**
 * The hover handlers that show a component's `tooltip`. Empty without one, so the component stays
 * non-interactive. The pointer's `global` position is in stage coordinates. `delay` defaults to
 * `TOOLTIP_DELAY_MS`.
 */
export const useTooltipHandlers = (text: string | undefined, delay?: number): TooltipHandlers => {
    const owner = useId();
    const textRef = useLatest(text);
    const delayRef = useLatest(delay);
    const hasTooltip = !!text;

    useEffect(() => {
        updateTooltipText(owner, text ?? '');
    }, [ owner, text ]);

    // A hovered component that unmounts takes its tooltip with it.
    useEffect(() => () => endTooltip(owner), [ owner ]);

    return useMemo<TooltipHandlers>(() => (hasTooltip
        ? {
                onPointerOver: event => beginTooltip(owner, textRef.current ?? '', event.global.x, event.global.y, delayRef.current ?? TOOLTIP_DELAY_MS),
                onPointerOut: () => endTooltip(owner),
            }
        : {}), [ owner, hasTooltip ]);
};
