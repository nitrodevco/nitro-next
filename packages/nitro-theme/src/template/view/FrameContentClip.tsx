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
    /** A frameless variant crops nothing. */
    variant?: string;
    frameId: string;
    frameName?: string;
    /** A root patch's look for it (`rootOverride`). */
    patchOverride?: FrameOverride;
    /**
     * Built with the layer escaping windows draw through (`undefined` when frameless). All windows
     * with their own context share it, so they keep tree order, as `setupGraphicsContext` does.
     */
    children: (escape: RenderLayer | undefined) => ReactNode;
}

/**
 * A frame's children, cut as the client cuts them at the `_CONTENT` container (the rule of
 * `ClipEscapeContext`). A child drawn into it (`use_parent_graphic_context`) is cut at the content
 * area, so `navigator_frame_2`'s border at (-3, -3) does not cover the frame's edge columns. A child
 * with its own graphic context is not masked and draws out over the margins (the group forum's
 * `top_part`, the navigator's `white_background`), cropped only at the frame's rectangle by
 * `ContentArea`.
 */
export const FrameContentClip = ({ width, height, margins, variant, frameId, frameName, patchOverride, children }: FrameContentClipProps) => {
    const [ mask, setMask ] = useState<PixiGraphics | null>(null);
    // The frame's own layer: escaping children stop at its crop, whatever clips round the frame.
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
