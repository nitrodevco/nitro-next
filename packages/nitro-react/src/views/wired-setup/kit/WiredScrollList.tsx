/**
 * A column of kit components that scrolls (`ScrollListPreset`).
 *
 * The list is as high as its content, clamped to `[minHeight, maxHeight]`; past `maxHeight` a
 * scrollbar appears to the right of the content, which narrows to make room for it.
 * `centerHorizontally` centres static-width children across the list.
 *
 * `ListScrollParams.alwaysShowScrollbar` has no prop: despite its name it lets the bar hide, which
 * the theme's scroll area does anyway. `stickyHeader` / `stickyFooter` are read by the frame preset,
 * not by this list.
 */
import { Container } from 'pixi.js';
import { ReactNode, useState } from 'react';

import { Box, ColorLayer, ScrollArea, useLayoutSize } from '#base/theme';
import { clamp } from '#base/utils/clamp';

import { useWiredFillLayout } from './useWiredFillLayout';
import { WiredFlow } from './WiredFlow';
import { useWiredStyle } from './WiredStyleContext';

/** To the right of the scrollbar. */
const SCROLLBAR_MARGIN = 3;

export interface WiredScrollListProps {
    minHeight: number;
    maxHeight: number;
    /** Centres static-width children. Default `false`. */
    centerHorizontally?: boolean;
    /** Default: the style's `genericVerticalSpacing`. */
    spacing?: number;
    /** A CSS colour. */
    backgroundColor?: string;
    children?: ReactNode;
}

export const WiredScrollList = ({ minHeight, maxHeight, centerHorizontally = false, spacing, backgroundColor, children }: WiredScrollListProps) => {
    const style = useWiredStyle();
    const fillLayout = useWiredFillLayout();
    const [ contentNode, setContentNode ] = useState<Container | null>(null);
    const { height: contentHeight } = useLayoutSize(contentNode);
    // Never 0: Yoga gives content offered no height none, without measuring it, so a list without a `minHeight` would stay shut.
    const height = Math.max(1, clamp(Math.ceil(contentHeight), minHeight, maxHeight));

    return (
        <Box layout={{ flexDirection: 'column', height, flexShrink: 0, ...fillLayout }}>
            {backgroundColor && <ColorLayer color={backgroundColor} />}
            <ScrollArea
                variant={style.scrollbarVariant}
                layout={{ width: 'auto', height, gap: 0, marginRight: (contentHeight > height) ? SCROLLBAR_MARGIN : 0 }}
                contentLayout={{ position: 'relative', width: '100%', flexDirection: 'column' }}
            >
                <Box
                    ref={setContentNode}
                    layout={{ flexDirection: 'column', alignItems: centerHorizontally ? 'center' : 'stretch', gap: spacing ?? style.genericVerticalSpacing, width: '100%' }}
                >
                    <WiredFlow direction="column">
                        {children}
                    </WiredFlow>
                </Box>
            </ScrollArea>
        </Box>
    );
};
