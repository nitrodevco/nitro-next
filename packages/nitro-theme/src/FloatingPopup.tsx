/**
 * A popup that floats above every window and closes on a press outside it (a drop menu's expanded
 * view, the wired variable picker's sub menus).
 *
 * A window's content area clips, and these reach past its edge. `@pixi/react` has no portal, so
 * after mount the popup's container is moved into the screen-sized layer all windows live in (or,
 * inside a `ModalDialog`, into that modal's container) and handed back before React unmounts it.
 * React only ever talks to the container itself, never to its position in the display list.
 *
 * `x` / `y` are screen coordinates: take them from `getGlobalRect(anchor)` in the handler that opens
 * the popup. A pointer press anywhere outside the popup (its overflowing children count as inside)
 * calls `onOutsideClick`.
 */
import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Container } from 'pixi.js';
import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Box, BoxLayout } from './Box';
import { useLatest, useRevealWhenSettled } from './hooks';
import { ClipEscapeContext } from './template/view/templateViewContext';
import { ClientPointToStage, isModalDialogContainer, WindowPlacedContext } from './utils';

/** Above every frame (their z-indices count up from 100), below the tooltip layer (100000). */
const POPUP_Z_INDEX = 90000;

export interface FloatingPopupProps {
    x: number;
    y: number;
    onOutsideClick: () => void;
    layout?: BoxLayout;
    children?: ReactNode;
}

/** Whether a native pointer event landed on the popup. */
const isInsidePopup = (node: Container, event: PointerEvent): boolean => {
    const canvas = GetRenderer().canvas;

    if (!canvas) return true;

    const point = ClientPointToStage(canvas, event.clientX, event.clientY);

    return node.getBounds().containsPoint(point.x, point.y);
};

export const FloatingPopup = ({ x, y, onOutsideClick, layout, children }: FloatingPopupProps) => {
    const hostRef = useRef<Container>(null);
    const popupRef = useRef<Container>(null);
    // The node as state as well, for `useRevealWhenSettled`: a ref cannot be read while rendering.
    const [ popupNode, setPopupNode ] = useState<Container | null>(null);
    const attachPopup = useCallback((node: Container | null) => {
        popupRef.current = node;

        // Hit-test the whole drawn area, not the laid-out box: Pixi prunes a container's children
        // outside its `hitArea`, and a sub list of the variable picker is positioned well outside
        // the popup's own layout.
        if (node) node.hitArea = { contains: (x: number, y: number) => node.getLocalBounds().rectangle.contains(x, y) };

        setPopupNode(node);
    }, []);
    // Kept unrendered until its lists and scrollbars have been laid out, rather than drawn half built for a frame or two.
    const revealed = useRevealWhenSettled(popupNode);
    const onOutsideClickRef = useLatest(onOutsideClick);

    useLayoutEffect(() => {
        const host = hostRef.current;
        const popup = popupRef.current;

        if (!host || !popup || !(host instanceof Container)) return;

        let layer: Container = host;

        // Inside a modal dialog the popup stays in that modal's container, over its dialog, which is
        // above the window layer's popups (as in Flash).
        while (layer.parent?.parent && !isModalDialogContainer(layer)) layer = layer.parent;

        layer.addChild(popup);

        return () => {
            if (!host.destroyed && !popup.destroyed) host.addChild(popup);
        };
    }, []);

    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            const popup = popupRef.current;

            if (!popup || isInsidePopup(popup, event)) return;

            onOutsideClickRef.current();
        };

        window.addEventListener('pointerdown', onPointerDown);

        return () => window.removeEventListener('pointerdown', onPointerDown);
    }, []);

    const popup = (
        <Box
            ref={attachPopup}
            x={x}
            y={y}
            zIndex={POPUP_Z_INDEX}
            renderable={revealed}
            eventMode="static"
            layout={{ position: 'absolute', left: 0, top: 0, ...layout }}
        >
            {/*
             * The popup places itself, so a `Frame` in here stays where it is rendered rather than
             * moving itself onto the window layer. The popup is under no window's mask: a template
             * in it draws in the popup, not through the escape layer of the window that opened it,
             * which stays inside that window.
             */}
            <WindowPlacedContext.Provider value={true}>
                <ClipEscapeContext.Provider value={undefined}>
                    {children}
                </ClipEscapeContext.Provider>
            </WindowPlacedContext.Provider>
        </Box>
    );

    return (
        <Box
            ref={hostRef}
            layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
        >
            {popup}
        </Box>
    );
};
