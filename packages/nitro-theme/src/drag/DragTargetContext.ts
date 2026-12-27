import { FederatedPointerEvent } from 'pixi.js';
import { createContext } from 'react';

/**
 * Lets the windows inside a `mouse_dragging_target` window start dragging it. A
 * `mouse_dragging_trigger` drags the first ancestor or self with the target flag, which is the
 * nearest provider of this context. See `useDragTarget` and `useDragTrigger`.
 */
export interface DragTargetController {
    /** Grab the target at the pointer of this press. */
    begin: (event: FederatedPointerEvent) => void;
}

/** The nearest `mouse_dragging_target` ancestor's controller, or `null` outside one. */
export const DragTargetContext = createContext<DragTargetController | null>(null);
