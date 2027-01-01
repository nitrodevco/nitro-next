import { Container } from 'pixi.js';

import { isModalDialogContainer } from '../utils/modalLayer';
import { getWindowLayer } from '../utils/windowLayer';

export interface FramePlace {
    x: number;
    y: number;
    width: number;
    /** How much of the frame, from its top, has to stay above the desktop's bottom edge. */
    reach: number;
}

/**
 * Where a top-level frame may be (`FrameController`): its whole width on the desktop, and down to
 * `reach`, its title bar or all of it. One wider than the desktop hangs over the left edge, which
 * leaves its close button in reach; one too tall keeps its title bar at the top.
 */
export const keepFrameOnDesktop = ({ x, y, width, reach }: FramePlace, desktop: { width: number; height: number }): { x: number; y: number } => ({
    x: Math.min(Math.max(0, x), Math.floor(desktop.width - width)),
    y: Math.max(0, Math.min(y, Math.floor(desktop.height - reach))),
});

/**
 * A container's place on the stage from the layout as it stands. In a `layout` event the transforms
 * `toGlobal` reads are still the previous ones. For containers nothing scales, as windows are.
 */
export const getLaidOutOrigin = (node: Container): { x: number; y: number } => {
    let x = 0;
    let y = 0;

    for (let current: Container | null = node; current; current = current.parent) {
        const computed = current.layout?.computedLayout;

        x += current.x + (computed?.left ?? 0);
        y += current.y + (computed?.top ?? 0);
    }

    return { x, y };
};

const frameContainers = new WeakSet<Container>();

/** Marks a `Frame`'s own container, which the frames inside it are part of. */
export const markFrameContainer = (node: Container): void => {
    frameContainers.add(node);
};

/** Whether the frame is the desktop's or the modal layer's own, and not part of another window. */
export const isDesktopFrame = (node: Container): boolean => {
    const layer = getWindowLayer();

    for (let current = node.parent; current; current = current.parent) {
        if (frameContainers.has(current)) return false;

        if ((current === layer) || isModalDialogContainer(current)) return true;
    }

    return false;
};
