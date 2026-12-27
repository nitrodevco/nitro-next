/**
 * The masked viewport `ScrollArea` draws its content in: the content is translated by
 * `-scrollOffset`, with the state in the caller's `useScrollController`.
 *
 * - The mask is the viewport's own child (`FillLayout`): `overflow: 'hidden'` only masks a
 *   `LayoutContainer`, and a sibling mask renders what it clips invisible ("Mask bounds, renderable
 *   is not inside the root container").
 * - `alignItems: 'flex-start'` is required: Yoga's `stretch` would size the content to the
 *   viewport's height, so it would never scroll.
 * - Mask and content are both `roundPixels`: the offset is often fractional and `FlashText` rounds
 *   its sprites, so otherwise the mask shaves the tallest glyphs.
 * - The whole box is a hit target (`attachBoxHitArea`), so the wheel also scrolls over the gaps
 *   between items that let presses through (`pointerTransparent`).
 */
import { Container as PixiContainer, FederatedWheelEvent, Graphics as PixiGraphics } from 'pixi.js';
import { ReactNode, useState } from 'react';

import { BoxLayout } from '../Box';
import { FillLayout } from './FillLayout';
import { attachBoxHitArea } from './interaction';

export interface ScrollViewportProps {
    viewportRef: (node: PixiContainer | null) => void;
    contentRef: (node: PixiContainer | null) => void;
    onWheel: (event: FederatedWheelEvent) => void;
    scrollOffset: number;
    vertical: boolean;
    layout?: BoxLayout;
    /** How the scrolled children stack. */
    contentLayout: BoxLayout;
    children?: ReactNode;
}

export const ScrollViewport = ({ viewportRef, contentRef, onWheel, scrollOffset, vertical, layout, contentLayout, children }: ScrollViewportProps) => {
    const [ maskNode, setMaskNode ] = useState<PixiGraphics | null>(null);

    return (
        <pixiContainer
            ref={(node) => {
                if (node) attachBoxHitArea(node);
                viewportRef(node);
            }}
            eventMode="static"
            onWheel={onWheel}
            mask={maskNode ?? undefined}
            layout={{ alignItems: 'flex-start', ...layout }}
        >
            <pixiGraphics
                ref={setMaskNode}
                eventMode="none"
                roundPixels
                layout={FillLayout}
                draw={(g) => { g.clear().rect(0, 0, 1, 1).fill(0xFFFFFF); }}
            />
            <pixiContainer
                ref={contentRef}
                roundPixels
                x={vertical ? 0 : -scrollOffset}
                y={vertical ? -scrollOffset : 0}
                layout={contentLayout}
            >
                {children}
            </pixiContainer>
        </pixiContainer>
    );
};
