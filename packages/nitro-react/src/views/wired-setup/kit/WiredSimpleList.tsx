/**
 * The kit's list: children stacked in a column, or laid out in a row (`SimpleListViewPreset`).
 *
 * In a row the children with a static width keep it and the rest share what is left in equal parts;
 * when every child is static the list itself is (as wide as they are). A child that renders nothing
 * takes no room and no gap, as an invisible one does in Flash.
 *
 * The default gap is crossed over, as in Flash: the style's `genericHorizontalSpacing` for a column
 * and `genericVerticalSpacing` for a row (both are 5 in every style).
 */
import { Container } from 'pixi.js';
import { ReactNode, Ref } from 'react';

import { Box, BoxLayout, ColorLayer } from '#base/theme';

import { useWiredFillLayout, WiredStaticWidth } from './useWiredFillLayout';
import { WiredFlow } from './WiredFlow';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredSimpleListProps {
    /** `true` stacks the children, `false` lays them in a row. Default `true`. */
    vertical?: boolean;
    /** Rows only: centres the children on the row's height. */
    centerVertically?: boolean;
    /** Default: the style's generic spacing. */
    spacing?: number;
    minHeight?: number;
    /** A CSS colour. */
    backgroundColor?: string;
    /**
     * Rows only: the list's own static width, `'content'` when all children are static. Default: it
     * fills.
     */
    staticWidth?: WiredStaticWidth;
    layout?: BoxLayout;
    ref?: Ref<Container>;
    children?: ReactNode;
}

export const WiredSimpleList = ({ vertical = true, centerVertically = false, spacing, minHeight, backgroundColor, staticWidth, layout, ref, children }: WiredSimpleListProps) => {
    const style = useWiredStyle();
    const fillLayout = useWiredFillLayout(vertical ? undefined : staticWidth);
    const gap = spacing ?? (vertical ? style.genericHorizontalSpacing : style.genericVerticalSpacing);

    return (
        <Box
            ref={ref}
            layout={{
                flexDirection: vertical ? 'column' : 'row',
                alignItems: vertical ? 'stretch' : (centerVertically ? 'center' : 'flex-start'),
                gap,
                minHeight,
                flexShrink: 0,
                ...fillLayout,
                ...layout,
            }}
        >
            {backgroundColor && <ColorLayer color={backgroundColor} />}
            <WiredFlow direction={vertical ? 'column' : 'row'}>
                {children}
            </WiredFlow>
        </Box>
    );
};
