import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { getLaidOutOrigin, isDesktopFrame, keepFrameOnDesktop, markFrameContainer } from '../drag/keepFrameOnDesktop';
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
    origDx: number;
    origDy: number;
};

/** What stays in reach of a dragged window without a title bar, and a title bar's height until it is laid out. */
const MIN_VISIBLE = 40;

type FrameOffset = { dx: number; dy: number };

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
    /**
     * The frame's title bar. A frame on the desktop that has one is kept on it (`keepFrameOnDesktop`)
     * as it opens, moves or changes size, and as the desktop does; one without moves freely.
     */
    titleBarRef?: RefObject<PixiContainer | null>;
    /** All of the frame's height stays on the desktop, where it fits, and not only its title bar. */
    keepFullHeightVisible?: boolean;
}

/**
 * A frame's place on the desktop: header drag (`WindowMouseDragger`), stack order, `window.center()`
 * and the reopen position per `id` (`frameStorage`). The offset is the container's `x`/`y`, which
 * @pixi/layout adds to Yoga's position. Drags listen on `window`: Pixi's `FederatedPointerEvent` has
 * no pointer capture.
 */
export const useFrameDrag = (id: string | undefined, { defaultPosition, remember = true, centered = false, onPositionChange, titleBarRef, keepFullHeightVisible = false }: FrameDragOptions = {}) => {
    const generatedId = useId();
    const stackId = id ?? generatedId;

    const frameRef = useRef<PixiContainer | null>(null);
    // The node as state as well: `useLayoutEvent` subscribes to a node, and a ref cannot be read while rendering.
    const [ frameNode, setFrameNode ] = useState<PixiContainer | null>(null);
    const centeringRef = useRef(centered);
    // Where the frame was last put by a drag or by centering, for the callbacks that report it.
    const latestOffsetRef = useRef<FrameOffset | null>(null);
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
        if (node) markFrameContainer(node);

        frameRef.current = node;

        setFrameNode(node);
    }, []);

    /** The offset nearest to `next` that keeps the frame on the desktop. */
    const keep = (node: PixiContainer, next: FrameOffset): FrameOffset => {
        const titleBar = titleBarRef?.current;
        const own = node.layout?.computedLayout;

        if (!titleBar || !own?.width || !own.height || !isDesktopFrame(node)) return next;

        const origin = getLaidOutOrigin(node);
        const base = { x: origin.x - node.x, y: origin.y - node.y };
        const title = titleBar.layout?.computedLayout;
        const reach = keepFullHeightVisible ? own.height : (title?.height ? (title.top + title.height) : MIN_VISIBLE);
        const kept = keepFrameOnDesktop({ x: base.x + next.dx, y: base.y + next.dy, width: own.width, reach }, GetDesktopSize());

        return { dx: kept.x - base.x, dy: kept.y - base.y };
    };

    /** Moves the frame to where `next` may take it; whether it moved. */
    const place = (next: FrameOffset): boolean => {
        if (!frameNode || frameNode.destroyed || dragStateRef.current) return false;

        const kept = keep(frameNode, next);
        const current = latestOffsetRef.current ?? { dx: frameNode.x, dy: frameNode.y };

        if ((current.dx === kept.dx) && (current.dy === kept.dy)) return false;

        latestOffsetRef.current = kept;

        setOffset(kept);

        return true;
    };

    const placeAndReport = (next: FrameOffset) => {
        if (!place(next) || !latestOffsetRef.current) return;

        onPositionChange?.({ x: latestOffsetRef.current.dx, y: latestOffsetRef.current.dy });
    };

    const placeRef = useLatest(place);
    const placeAndReportRef = useLatest(placeAndReport);
    const keepRef = useLatest(keep);

    useLayoutEvent(frameNode, () => {
        if (!frameNode) return;

        // `window.center()` happens once: the frame follows its size while hidden, and later size
        // changes only keep it on the desktop.
        if (!centeringRef.current || revealed) {
            placeAndReport(latestOffsetRef.current ?? { dx: frameNode.x, dy: frameNode.y });

            return;
        }

        const rect = getGlobalRect(frameNode);

        if (!rect.width || !rect.height) return;

        const desktop = GetDesktopSize();

        placeAndReport({
            dx: Math.trunc((desktop.width - rect.width) / 2),
            dy: Math.trunc((desktop.height - rect.height) / 2),
        });
    });

    // The desktop, or the modal layer's box, laid out again or taking the frame in. A layout effect,
    // so an unmounting frame stops listening before `Frame` hands its container back.
    useLayoutEffect(() => {
        if (!(frameNode instanceof PixiContainer)) return;

        let parent: PixiContainer | null = null;

        const onParentLayout = () => placeAndReportRef.current(latestOffsetRef.current ?? { dx: frameNode.x, dy: frameNode.y });

        const follow = () => {
            parent?.off('layout', onParentLayout);
            parent = frameNode.parent;
            parent?.on('layout', onParentLayout);

            onParentLayout();
        };

        frameNode.on('added', follow);
        follow();

        return () => {
            frameNode.off('added', follow);
            parent?.off('layout', onParentLayout);
        };
    }, [ frameNode, placeAndReportRef ]);

    useEffect(() => (id ? subscribeFramePosition(id, moved => void placeRef.current(moved)) : undefined), [ id, placeRef ]);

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
            // The container's own position is the offset - and, while a drag is under way, ahead of the state.
            origDx: node.x,
            origDy: node.y,
        };

        const handleMove = (moveEvent: PointerEvent) => {
            const dragState = dragStateRef.current;

            if (!dragState || moveEvent.pointerId !== dragState.pointerId || node.destroyed) return;

            const dx = Math.floor(ClientToStage(moveEvent.clientX) - dragState.startX);
            const dy = Math.floor(ClientToStage(moveEvent.clientY) - dragState.startY);
            let next: FrameOffset = { dx: dragState.origDx + dx, dy: dragState.origDy + dy };

            if (titleBarRef?.current && isDesktopFrame(node)) {
                next = keepRef.current(node, next);
            } else {
                const desktop = GetDesktopSize();

                next = {
                    dx: dragState.origDx + Math.floor(clamp(dragState.startGlobalX + dx, MIN_VISIBLE - getGlobalRect(node).width, desktop.width - MIN_VISIBLE)) - dragState.startGlobalX,
                    dy: dragState.origDy + Math.floor(clamp(dragState.startGlobalY + dy, 0, desktop.height - MIN_VISIBLE)) - dragState.startGlobalY,
                };
            }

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
    }, [ dropOptionsRef, keepRef, titleBarRef, startPointerDrag, stopDragging ]);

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
