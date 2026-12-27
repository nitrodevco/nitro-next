import { Container as PixiContainer, Texture } from 'pixi.js';
import { useEffect, useState } from 'react';

import { useLatest } from './useLatest';

/** Animation frames a container has to stay unchanged, with a size and in place, before it is shown. */
const SETTLE_FRAMES = 2;
/** A container that never stops changing (an animated child) is shown after this many frames regardless. */
const MAX_HIDDEN_FRAMES = 12;

/**
 * What the container draws, as a string. Bounds and visible descendants with their textures, because
 * a late-mounted child (a scrollbar thumb) or a late texture changes neither bounds nor layout.
 */
const describe = (node: PixiContainer): string => {
    const { x, y, width, height } = node.getLocalBounds().rectangle;
    const parts: (string | number)[] = [ x, y, width, height ];

    const walk = (child: PixiContainer) => {
        if (!child.visible) return;

        parts.push((child as PixiContainer & { texture?: Texture }).texture?.uid ?? child.children.length);

        for (const grandChild of child.children) walk(grandChild);
    };

    walk(node);

    return parts.join(',');
};

/**
 * Whether a window is ready to be seen. Layout-dependent positions and sizes arrive one or more
 * renders late, so a window drawn at once would flash in the wrong place or size. It stays
 * `renderable = false` (still laid out, unlike `visible`, and skipped by the event boundary) until
 * it has a size, bounds and drawing are unchanged for a few frames, and `isPositioned` (may read
 * refs) agrees.
 */
export const useRevealWhenSettled = (node: PixiContainer | null, isPositioned?: () => boolean): boolean => {
    const [ revealed, setRevealed ] = useState(false);

    const isPositionedRef = useLatest(isPositioned);

    useEffect(() => {
        if (revealed || !(node instanceof PixiContainer)) return;

        let previous = '';
        let quietFrames = 0;
        let frames = 0;
        let handle = 0;

        const check = () => {
            if (node.destroyed) return;

            const bounds = node.getLocalBounds().rectangle;
            const current = describe(node);
            const settled = (bounds.width > 0) && (bounds.height > 0) && (current === previous) && (isPositionedRef.current?.() ?? true);

            previous = current;
            quietFrames = settled ? (quietFrames + 1) : 0;
            frames++;

            if ((quietFrames >= SETTLE_FRAMES) || (frames >= MAX_HIDDEN_FRAMES)) {
                setRevealed(true);

                return;
            }

            handle = requestAnimationFrame(check);
        };

        handle = requestAnimationFrame(check);

        return () => cancelAnimationFrame(handle);
    }, [ node, revealed ]);

    return revealed;
};
