/**
 * A slider knob dragged along its track: it moves as far as the pointer has since the press, held to
 * `0..travel`. The x is not rounded; a slider whose Flash knob stood on whole pixels rounds it.
 *
 * A template's `slider_button` takes `SLIDER_KNOB_BINDING` with it.
 */
import { FederatedPointerEvent } from 'pixi.js';

import { ClientToStage, TemplateBinding } from '#base/theme';
import { clamp } from '#base/utils';

import { useWindowPointerDrag } from './useWindowPointerDrag';

/**
 * The `slider_button`'s params (33073) make it a drag target that the theme moves with the pointer
 * (`useDragTarget`) on top of the view's layout: twice as far as the pointer, and still there once
 * let go. Holding that move at zero leaves the knob where the view puts it.
 */
export const SLIDER_KNOB_BINDING: Pick<TemplateBinding, 'moved'> = { moved: { x: 0, y: 0 } };

export interface SliderKnobDragHandlers {
    /** The knob's new x along the track, and the move that put it there. */
    onMove: (x: number, event: PointerEvent) => void;
    /** The pointer was let go or cancelled. */
    onEnd?: () => void;
}

export const useSliderKnobDrag = () => {
    const pointerDrag = useWindowPointerDrag();

    /** Follows the press from the knob at `knobX` on a track it can travel `travel` along. */
    const start = (event: FederatedPointerEvent, knobX: number, travel: number, handlers: SliderKnobDragHandlers) => {
        const pointerX = event.clientX;

        pointerDrag.start(event.pointerId, {
            onMove: move => handlers.onMove(clamp(knobX + ClientToStage(move.clientX - pointerX), 0, travel), move),
            onEnd: () => handlers.onEnd?.(),
        });
    };

    return { start, stop: pointerDrag.stop };
};
