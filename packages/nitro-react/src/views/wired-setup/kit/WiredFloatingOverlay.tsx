/**
 * Draws `children` over a kit component without the window's content area clipping it, as a Flash
 * child window reaching past its parent does (illumina's `warning_display` above an input is wider
 * than many dialogs). Internal to the kit.
 *
 * The container moves onto the window desktop after mount and is handed back before unmount. Unlike
 * a popup it keeps its window's place in the stack, just above it, so a window opened over the
 * dialog covers it too. It follows the component every frame and takes no pointer events.
 */
import { Container } from 'pixi.js';
import { ReactNode, useLayoutEffect, useRef } from 'react';

import { Box, getWindowLayer, isModalDialogContainer } from '#base/theme';

/** Whether the node and every ancestor are visible and rendered - the overlay hides with its component. */
const isShown = (node: Container): boolean => {
    for (let current: Container | null = node; current; current = current.parent) {
        if (!current.visible || !current.renderable) return false;
    }

    return true;
};

/** Above its own window, below the next one (window z-indices count up in whole steps). */
const ABOVE_WINDOW = 0.5;

export interface WiredFloatingOverlayProps {
    /** Laid out from the component's top left, at its width; what overflows is still drawn. */
    children: ReactNode;
}

export const WiredFloatingOverlay = ({ children }: WiredFloatingOverlayProps) => {
    const hostRef = useRef<Container>(null);
    const overlayRef = useRef<Container>(null);

    useLayoutEffect(() => {
        const host = hostRef.current;
        const overlay = overlayRef.current;

        if (!host || !overlay) return;

        // The window desktop, or inside a modal dialog that dialog's container, and the component's
        // own window in it.
        const desktop = getWindowLayer();
        let windowRoot: Container = host;

        while (windowRoot.parent && (windowRoot.parent !== desktop) && !isModalDialogContainer(windowRoot.parent)) windowRoot = windowRoot.parent;

        const layer = windowRoot.parent;

        if (!layer) return;

        layer.addChild(overlay);

        let frame = 0;
        let placed = '';

        const follow = () => {
            if (!host.destroyed && !overlay.destroyed) {
                const position = host.getGlobalPosition();
                const origin = layer.getGlobalPosition();
                const left = Math.round(position.x - origin.x);
                const top = Math.round(position.y - origin.y);
                const width = Math.round(host.layout?.computedLayout?.width ?? host.width);
                const key = `${left},${top},${width}`;

                // The layer lays its children out, so the overlay is placed through its layout.
                if (key !== placed) {
                    placed = key;
                    overlay.layout = { position: 'absolute', left, top, width };
                }

                overlay.zIndex = windowRoot.zIndex + ABOVE_WINDOW;
                overlay.visible = isShown(host);
            }

            frame = requestAnimationFrame(follow);
        };

        follow();

        return () => {
            cancelAnimationFrame(frame);

            if (!host.destroyed && !overlay.destroyed) host.addChild(overlay);
        };
    }, []);

    return (
        <Box
            ref={hostRef}
            eventMode="none"
            layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        >
            <Box
                ref={overlayRef}
                eventMode="none"
                layout={{ position: 'absolute', left: 0, top: 0, width: '100%' }}
            >
                {children}
            </Box>
        </Box>
    );
};
