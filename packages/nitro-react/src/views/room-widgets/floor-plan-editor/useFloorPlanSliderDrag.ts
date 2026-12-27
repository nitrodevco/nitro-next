import { FederatedPointerEvent } from 'pixi.js';

import { useWindowPointerDrag } from '#base/hooks';
import { ClientToStage, getGlobalRect, useLatest } from '#base/theme';

/**
 * The floor plan editor's two drag bars (`tile_height_colormap`, `wall_height_slider`): the value is
 * where along the bar the pointer is, times the number of steps. Returns the bar's `onPointerDown`.
 * The drag runs on window-level pointer events, so it keeps following once the pointer leaves the
 * bar.
 */
export const useFloorPlanSliderDrag = (steps: number, width: number, onChange: (value: number) => void, disabled = false) => {
    const onChangeRef = useLatest(onChange);
    const pointerDrag = useWindowPointerDrag();

    return (event: FederatedPointerEvent) => {
        if (disabled || (event.button !== 0)) return;

        const left = getGlobalRect(event.currentTarget).x;
        const pick = (clientX: number) => onChangeRef.current(Math.trunc(((ClientToStage(clientX) - left) / width) * steps));

        pointerDrag.start(event.pointerId, { onMove: move => pick(move.clientX) });

        pick(event.clientX);
    };
};
