/**
 * A slider knob dragged along its track - the gesture the WIRED slider, the sound settings' volumes
 * and the stacking helper share: from the knob's place when pressed, the knob moves as far as the
 * pointer has, held to `0..travel` (Flash's `WE_RELOCATED` on a button confined to its track). The
 * x is not rounded; a slider whose Flash knob stood on whole pixels rounds it.
 *
 * A template's `slider_button` takes `SLIDER_KNOB_BINDING` with it.
 */
import { FederatedPointerEvent } from 'pixi.js';

import { ClientToStage, TemplateBinding } from '#base/theme';
import { clamp } from '#base/utils';

import { useWindowPointerDrag } from './useWindowPointerDrag';

/**
 * What a template's `slider_button` binds beside its press. Its params (33073) make it a drag target
 * of its own, which the theme moves with the pointer (`useDragTarget`) on top of where the view
 * lays it out - twice as far as the pointer, and still there once it is let go. Holding that move at
 * nothing leaves the knob where the view puts it.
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
