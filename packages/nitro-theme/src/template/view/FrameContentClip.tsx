import { Graphics as PixiGraphics, RenderLayer } from 'pixi.js';
import { ReactNode, useState } from 'react';

import { FrameOverride, isFramelessVariant, useFrameOverride } from '../../utils';
import { DrawSlot } from './DrawSlot';
import { ClipEscapeContext } from './templateViewContext';

interface FrameContentClipProps {
    /** The frame's size and its content area's insets (`margins`). */
    width: number;
    height: number;
    margins: readonly [ number, number, number, number ];
    /** The frame's style and what `frame.overrides` finds it by: a frameless one crops nothing. */
    variant?: string;
    frameId: string;
    frameName?: string;
    /** A root patch's look for it (`rootOverride`). */
    patchOverride?: FrameOverride;
    /**
     * The frame's children, built with the layer its escaping windows draw through (`undefined` for
     * a frameless one): every window with a context of its own - a direct child, one under a split
     * or lifted sibling, one under a clipping window - goes through that one layer, so they keep
     * their tree order among themselves, as `setupGraphicsContext` adds every child's context in it.
     */
    children: (escape: RenderLayer | undefined) => ReactNode;
}

/**
 * A frame's children, cut as the client cuts them - the rule a clipping window follows
 * (`ClipEscapeContext`), for the frame's `_CONTENT` container: a child drawn into it
 * (`use_parent_graphic_context`) is cut at the content area (`WindowRenderer.childRectToClippedDrawRegion`
 * clips to each such parent's rect), so `navigator_frame_2`'s pale border at (-3, -3) stops there
 * rather than covering the frame's edge columns. A child with a graphic context of its own is a
 * display object beside the frame's, which no parent masks: it draws whole, out over the margins -
 * the group forum's `top_part` at x -5 to the frame's edges on both sides, the navigator's
 * `white_background` up to the title bar and across. `ContentArea` still crops it at the frame's
 * rectangle.
 */
export const FrameContentClip = ({ width, height, margins, variant, frameId, frameName, patchOverride, children }: FrameContentClipProps) => {
    const [ mask, setMask ] = useState<PixiGraphics | null>(null);
    // The frame's own: its escaping children stop at its crop, whatever clips round the frame.
    const [ escape ] = useState(() => new RenderLayer());
    const frameless = isFramelessVariant(useFrameOverride(frameId, frameName, patchOverride)?.variant ?? variant);
    const [ left, top, right, bottom ] = margins;
    const contentWidth = Math.max(0, width - left - right);
    const contentHeight = Math.max(0, height - top - bottom);

    return (
        <>
            <pixiContainer
                mask={frameless ? undefined : (mask ?? undefined)}
                layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
            >
                <pixiGraphics
                    ref={setMask}
                    visible={!frameless}
                    eventMode="none"
                    draw={(g) => {
                        g.clear();
                        g.rect(0, 0, contentWidth, contentHeight).fill(0xFFFFFF);
                    }}
                />
                {frameless
                    ? children(undefined)
                    : (
                            <ClipEscapeContext.Provider value={escape}>
                                {children(escape)}
                            </ClipEscapeContext.Provider>
                        )}
            </pixiContainer>
            {!frameless && <DrawSlot layer={escape} />}
        </>
    );
};
