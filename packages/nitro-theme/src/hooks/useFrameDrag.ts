import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { themeHost, useThemeWindowZIndex } from '../host';
import { clamp, ClientToStage, GetDesktopSize, getGlobalRect } from '../utils';
import { getStoredFramePosition, setStoredFramePosition, subscribeFramePosition } from '../utils/frameStorage';
import { useLatest } from './useLatest';
import { useLayoutEvent } from './useLayoutEvent';
import { useRevealWhenSettled } from './useRevealWhenSettled';
import { useWindowPointerDrag } from './useWindowPointerDrag';

type DragState = {
    pointerId: number;
    startX: number;
    startY: number;
    startGlobalX: number;
    startGlobalY: number;
    width: number;
    origDx: number;
    origDy: number;
};

const MIN_VISIBLE = 40;

export interface FrameDragOptions {
    /**
     * Where the frame opens, in screen pixels. It seeds the drag offset, which is what gets
     * remembered; a frame placed by `top`/`left` would reopen at that position plus its drag.
     */
    defaultPosition?: { x: number; y: number };
    /**
     * Whether a dragged window reopens where it was left. Off for a furniture dialog, which should
     * open against its furni every time.
     */
    remember?: boolean;
    /**
     * Opens centred in the viewport (`window.center()`). Centred again on every resize while still
     * hidden, since a content-sized frame is not final on its first layout.
     */
    centered?: boolean;
    /**
     * Told the position after each centring or drag, for a caller that keeps it itself and passes it
     * back as `defaultPosition`.
     */
    onPositionChange?: (position: { x: number; y: number }) => void;
}

/**
 * A frame's place on the desktop: header drag (`WindowMouseDragger`), stack order, `window.center()`
 * and the reopen position per `id` (`frameStorage`). The offset is the container's `x`/`y`, which
 * @pixi/layout adds to Yoga's position. Drags listen on `window`: Pixi's `FederatedPointerEvent` has
 * no pointer capture.
 */
export const useFrameDrag = (id: string | undefined, { defaultPosition, remember = true, centered = false, onPositionChange }: FrameDragOptions = {}) => {
    const generatedId = useId();
    const stackId = id ?? generatedId;

    const frameRef = useRef<PixiContainer | null>(null);
    // The node as state as well: `useLayoutEvent` subscribes to a node, and a ref cannot be read while rendering.
    const [ frameNode, setFrameNode ] = useState<PixiContainer | null>(null);
    const centeringRef = useRef(centered);
    // Where the frame was last put by a drag or by centering, for the callbacks that report it.
    const latestOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
    const dragStateRef = useRef<DragState | null>(null);
    const pointerDrag = useWindowPointerDrag();

    const [ offset, setOffset ] = useState(() => {
        const opened = { dx: defaultPosition?.x ?? 0, dy: defaultPosition?.y ?? 0 };

        if (!id || !remember) return opened;

        return getStoredFramePosition(id) ?? opened;
    });

    // Unrendered until it has been laid out and put at its offset - see `useRevealWhenSettled`.
    const revealed = useRevealWhenSettled(frameNode, () => {
        const latest = latestOffsetRef.current;

        return !latest || !(frameNode instanceof PixiContainer) || ((frameNode.x === latest.dx) && (frameNode.y === latest.dy));
    });
    const zIndex = useThemeWindowZIndex(stackId);
    const { bringWindowToFront, releaseWindow } = themeHost();

    useEffect(() => {
        bringWindowToFront(stackId);

        // A generated id is never seen again once the frame unmounts: without this, every such
        // frame opened left an entry in the stack for the rest of the session.
        if (!id) return () => releaseWindow(stackId);
    }, [ id, stackId, bringWindowToFront, releaseWindow ]);

    const { start: startPointerDrag, stop: stopPointerDrag } = pointerDrag;
    const stopDragging = useCallback(() => {
        stopPointerDrag();
        dragStateRef.current = null;
    }, [ stopPointerDrag ]);

    const attachFrame = useCallback((node: PixiContainer | null) => {
        frameRef.current = node;

        setFrameNode(node);
    }, []);

    useLayoutEvent(frameNode, () => {
        // `window.center()` happens once: the frame follows its size while hidden, and later size
        // changes leave it where it is, as in Flash.
        if (!centeringRef.current || !frameNode || revealed) return;

        const rect = getGlobalRect(frameNode);

        if (!rect.width || !rect.height) return;

        // As `WindowController.center`: a frame wider or taller than the desktop hangs over both
        // edges (frames are not `bound_to_parent_rect`).
        const desktop = GetDesktopSize();
        const next = {
            dx: Math.trunc((desktop.width - rect.width) / 2),
            dy: Math.trunc((desktop.height - rect.height) / 2),
        };

        const last = latestOffsetRef.current;

        if (last && (last.dx === next.dx) && (last.dy === next.dy)) return;

        latestOffsetRef.current = next;

        setOffset(next);
        onPositionChange?.({ x: next.dx, y: next.dy });
    });

    useEffect(() => {
        if (!id) return;

        return subscribeFramePosition(id, (moved) => {
            if (dragStateRef.current) return;

            latestOffsetRef.current = moved;

            setOffset(moved);
        });
    }, [ id ]);

    // What the release reads, so `startDrag` itself never changes.
    const dropOptionsRef = useLatest({ id, remember, onPositionChange });

    /*
     * Starts the drag from the press that grabs the frame, wherever it landed.
     *
     * Moves go straight onto the container and the offset is committed at release: state on every
     * move re-rendered the whole frame and made Pixi rebuild its instruction set. The callback is
     * stable because it is the `DragTargetContext` value, and a new one would re-render every drag
     * trigger in the window.
     */
    const startDrag = useCallback((event: FederatedPointerEvent | PointerEvent) => {
        if (event.button !== 0) return;

        const node = frameRef.current;

        if (!node) return;

        const rect = getGlobalRect(node);

        dragStateRef.current = {
            pointerId: event.pointerId,
            startX: ClientToStage(event.clientX),
            startY: ClientToStage(event.clientY),
            startGlobalX: rect.x,
            startGlobalY: rect.y,
            width: rect.width,
            // The container's own position is the offset - and, while a drag is under way, ahead of the state.
            origDx: node.x,
            origDy: node.y,
        };

        const handleMove = (moveEvent: PointerEvent) => {
            const dragState = dragStateRef.current;

            if (!dragState || moveEvent.pointerId !== dragState.pointerId || node.destroyed) return;

            const dx = Math.floor(ClientToStage(moveEvent.clientX) - dragState.startX);
            const dy = Math.floor(ClientToStage(moveEvent.clientY) - dragState.startY);
            const desktop = GetDesktopSize();

            const newLeft = Math.floor(clamp(dragState.startGlobalX + dx, MIN_VISIBLE - dragState.width, desktop.width - MIN_VISIBLE));
            const newTop = Math.floor(clamp(dragState.startGlobalY + dy, 0, desktop.height - MIN_VISIBLE));

            const next = {
                dx: dragState.origDx + (newLeft - dragState.startGlobalX),
                dy: dragState.origDy + (newTop - dragState.startGlobalY),
            };

            latestOffsetRef.current = next;

            // What the frame's `x`/`y` props set; they only write again once the state changes.
            node.x = next.dx;
            node.y = next.dy;
        };

        const handleUp = (upEvent: PointerEvent) => {
            if (dragStateRef.current?.pointerId !== upEvent.pointerId) return;

            stopDragging();

            const dropped = latestOffsetRef.current;

            if (!dropped) return;

            setOffset(dropped);

            const { id: dropId, remember: dropRemember, onPositionChange: dropPositionChange } = dropOptionsRef.current;

            if (dropId && dropRemember) setStoredFramePosition(dropId, dropped);

            dropPositionChange?.({ x: dropped.dx, y: dropped.dy });
        };

        startPointerDrag(event.pointerId, { onMove: handleMove, onEnd: handleUp });
    }, [ dropOptionsRef, startPointerDrag, stopDragging ]);

    const handleHeaderPointerDown = useCallback((event: FederatedPointerEvent | PointerEvent) => {
        // Only a press on the header itself drags: one on a button in it (help, menu) is that
        // button's, as `MouseEventProcessor` gives a press to the window under the pointer.
        if (event instanceof FederatedPointerEvent && event.target !== event.currentTarget) return;

        startDrag(event);
    }, [ startDrag ]);

    // A press anywhere in the window raises it, before whatever it lands on handles it - in the
    // capture phase, so a child that stops the press (a close button, a scrollbar) still raises it.
    useEffect(() => {
        if (!frameNode) return;

        const activate = () => {
            centeringRef.current = false;

            bringWindowToFront(stackId);
        };

        frameNode.on('pointerdowncapture', activate);

        return () => {
            frameNode.off('pointerdowncapture', activate);
        };
    }, [ frameNode, stackId, bringWindowToFront ]);

    return { frameRef, attachFrame, offset, zIndex, revealed, onHeaderPointerDown: handleHeaderPointerDown, startDrag };
};
