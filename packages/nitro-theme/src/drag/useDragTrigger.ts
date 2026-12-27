import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useContext } from 'react';

import { DragTargetContext, DragTargetController } from './DragTargetContext';

/**
 * Whether a press on `event.target` reached `event.currentTarget` unclaimed. In Flash a press climbs
 * to the parent only while no window handles it, so a button inside a drag bar is pressed, not
 * dragged. A Pixi press bubbles past a button that handles it unless the button stops it, so a node
 * between the two with a press or click handler of its own takes the press.
 */
export const reachedUnclaimed = (event: FederatedPointerEvent): boolean => {
    let node = event.target as PixiContainer | null;

    while (node && node !== event.currentTarget) {
        if (node.onpointerdown || node.onpointertap || node.onclick || node.onmousedown) return false;

        node = node.parent;
    }

    return true;
};

/**
 * The press handler of a `mouse_dragging_trigger` window: drags the nearest `mouse_dragging_target`,
 * which is `ownTarget` when the same window carries both flags, else the nearest
 * `DragTargetContext`. `undefined` when disabled, so a non-trigger adds no handler.
 */
export const useDragTrigger = (enabled: boolean, ownTarget?: DragTargetController | null): ((event: FederatedPointerEvent) => void) | undefined => {
    const inherited = useContext(DragTargetContext);
    const target = ownTarget ?? inherited;

    if (!enabled || !target) return undefined;

    return (event: FederatedPointerEvent) => {
        // The primary button only, as in Flash.
        if (event.button !== 0 || !reachedUnclaimed(event)) return;

        target.begin(event);
    };
};
