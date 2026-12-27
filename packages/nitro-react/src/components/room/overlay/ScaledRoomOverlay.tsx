/**
 * A window drawn over the room at the room's zoom (`ScaledWindow`), used by the WIRED leaderboard
 * panel and the furniture labels. The content is a Pixi container scaled by the zoom, so Pixi routes
 * the pointer through the scale itself. On top of that:
 * - `scale` follows the room on every room frame: `geometry.scale / 64 * |canvas scale|`.
 * - `draggable`: while set, the whole window is dragged and its content takes no input.
 * - A scrollbar lift dragged inside it follows the pointer in the content's own pixels.
 *
 * Users mount it among the room widgets before the others, so the leaderboard and the labels are
 * under the rest of the room UI.
 */
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { ReactNode, useEffect, useLayoutEffect, useRef } from 'react';

import { getLayoutSize, useRoomFramePlacement, useWindowPointerDrag } from '#base/hooks';
import { Box, ClientToStage, useLatest } from '#base/theme';

import { getRoomOverlayScale } from './getRoomOverlayScale';

export type ScaledRoomOverlayProps = {
    /**
     * Where the window's top-left goes, given its size on screen (content size times `scale`) and
     * the scale; null hides it. Called after every room frame. The result is rounded, as in Flash.
     */
    place: (width: number, height: number, scale: number) => { x: number; y: number } | null;
    /** Drag the whole window; its content takes no input meanwhile. */
    draggable?: boolean;
    /** Each drag step's new top-left and on-screen size. */
    onDragged?: (x: number, y: number, width: number, height: number) => void;
    /** Opacity, e.g. 0.35 for a leaderboard that is not the one being edited. */
    alpha?: number;
    children?: ReactNode;
};

export const ScaledRoomOverlay = ({ place, draggable = false, onDragged, alpha = 1, children }: ScaledRoomOverlayProps) => {
    const nodeRef = useRef<PixiContainer>(null);
    const placedRef = useRef(false);
    const dragRef = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null);

    const onDraggedRef = useLatest(onDragged);

    /** Scales the window to the room and puts it where `place` says; a drag holds it where the pointer put it. */
    const placeNode = (node: PixiContainer): boolean => {
        if (dragRef.current) return placedRef.current;

        const scale = getRoomOverlayScale();
        const { width, height } = getLayoutSize(node);

        node.scale.set(scale);

        // A window with no measured size yet is not placed: it would show somewhere else for a frame.
        const position = (width && height) ? place(Math.ceil(width * scale), Math.ceil(height * scale), scale) : null;

        if (!position) return false;

        node.x = Math.round(position.x);
        node.y = Math.round(position.y);

        return true;
    };

    useRoomFramePlacement(nodeRef, {
        place: placeNode,
        onPlaced: (placed) => {
            placedRef.current = placed;

            if (nodeRef.current) nodeRef.current.alpha = placed ? alpha : 0;
        },
    });

    // Drawn transparent until the first frame places it.
    useLayoutEffect(() => {
        if (nodeRef.current && !placedRef.current) nodeRef.current.alpha = 0;
    }, []);

    useEffect(() => {
        if (nodeRef.current && placedRef.current) nodeRef.current.alpha = alpha;
    }, [ alpha ]);

    const pointerDrag = useWindowPointerDrag();
    const { stop: stopPointerDrag } = pointerDrag;

    // Turning `draggable` off ends a drag under way.
    useEffect(() => {
        if (draggable) return;

        dragRef.current = null;
        stopPointerDrag();
    }, [ draggable, stopPointerDrag ]);

    const onPointerDown = (event: FederatedPointerEvent) => {
        const node = nodeRef.current;

        if (!draggable || !node) return;

        event.stopPropagation();
        dragRef.current = { pointerX: event.clientX, pointerY: event.clientY, x: node.x, y: node.y };

        const move = (moveEvent: PointerEvent) => {
            const drag = dragRef.current;

            if (!drag || !nodeRef.current) return;

            const x = Math.round(drag.x + ClientToStage(moveEvent.clientX - drag.pointerX));
            const y = Math.round(drag.y + ClientToStage(moveEvent.clientY - drag.pointerY));
            const { width, height } = getLayoutSize(nodeRef.current);
            const scale = nodeRef.current.scale.x;

            nodeRef.current.x = x;
            nodeRef.current.y = y;
            onDraggedRef.current?.(x, y, Math.ceil(width * scale), Math.ceil(height * scale));
        };

        pointerDrag.start(event.pointerId, {
            onMove: move,
            onEnd: () => {
                dragRef.current = null;
            },
        });
    };

    return (
        <Box
            ref={nodeRef}
            layout={{ position: 'absolute', top: 0, left: 0 }}
            eventMode={draggable ? 'static' : 'passive'}
            interactiveChildren={!draggable}
            cursor={draggable ? 'move' : undefined}
            onPointerDown={onPointerDown}
        >
            {children}
        </Box>
    );
};
