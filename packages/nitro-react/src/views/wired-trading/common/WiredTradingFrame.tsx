/**
 * The frame of the ubuntu-styled wired trading windows (`AbstractUbuntuWiredUI`): the `frame`
 * template around a list of parts, as wide as `width` and as high as its parts. With `scroll` the
 * parts scroll between `minHeight` and `maxHeight`, or once the window would be taller than the
 * desktop; the footer is the last part and scrolls with them, as in Flash, unless it is given as
 * `stickyFooter`, which stays under them.
 *
 * The window is centred the first time it shows; with `rememberLocation` it keeps its place after
 * that.
 */
import { Container } from 'pixi.js';
import { ReactNode, useState } from 'react';

import { Box, Frame, GetDesktopSize, useLayoutSize, useViewportSize } from '#base/theme';
import { WiredScrollList } from '#base/views/wired-setup/kit/WiredScrollList';
import { WiredSpacer } from '#base/views/wired-setup/kit/WiredSpacer';
import { WiredStyleProvider } from '#base/views/wired-setup/kit/WiredStyleContext';
import { UBUNTU_WIRED_STYLE } from '#base/wired';

const FRAME_MARGIN_TOP = 33;
const FRAME_MARGIN_BOTTOM = 8;
const FRAME_MARGIN_SIDE = 1;

export interface WiredTradingFrameProps {
    id: string;
    /** A literal, already translated. */
    title: string;
    width: number;
    /** `'desktop'` keeps all of the window on the desktop. */
    scroll?: { minHeight: number; maxHeight: number } | 'desktop';
    /** The footer, under the parts that scroll. */
    stickyFooter?: ReactNode;
    xOffsetFromCenter?: number;
    rememberLocation?: boolean;
    /** Moves the window from where it would open, to stagger the reward popups. */
    openOffset?: { x: number; y: number };
    onClose: () => void;
    /** The frame's parts in order; `null` / `false` parts are left out. */
    parts: ReactNode[];
}

export const WiredTradingFrame = ({ id, title, width, scroll, stickyFooter, xOffsetFromCenter = 0, rememberLocation = false, openOffset, onClose, parts }: WiredTradingFrameProps) => {
    const [ centeredAt ] = useState(() => {
        const desktop = GetDesktopSize();

        return { x: Math.max(0, Math.round((desktop.width - width) / 2) + xOffsetFromCenter + (openOffset?.x ?? 0)), y: Math.max(0, Math.round((desktop.height - 300) / 2) + (openOffset?.y ?? 0)) };
    });
    const [ footerNode, setFooterNode ] = useState<Container | null>(null);
    const { height: footerHeight } = useLayoutSize(footerNode);
    const shown = parts.filter(part => (part !== null) && (part !== false) && (part !== undefined));
    const contentWidth = width - (FRAME_MARGIN_SIDE * 2);
    const style = UBUNTU_WIRED_STYLE;
    const desktop = useViewportSize();
    const reserved = stickyFooter ? Math.ceil(footerHeight) : 0;
    // The list's limits are what the footer leaves, the space over it scrolling with the parts.
    const given = (scroll && (scroll !== 'desktop')) ? { ...scroll, reserved: reserved + (stickyFooter ? style.sectionSpacing : 0) } : { minHeight: 0, maxHeight: desktop.height - FRAME_MARGIN_TOP - FRAME_MARGIN_BOTTOM, reserved };
    const minHeight = Math.max(0, given.minHeight - given.reserved);
    const maxHeight = Math.max(minHeight, given.maxHeight - given.reserved);

    const list = shown.map((part, index) => (
        <Box
            key={index}
            layout={{ flexDirection: 'column', alignItems: 'stretch', flexShrink: 0 }}
        >
            {part}
            {((index < (shown.length - 1)) || !!stickyFooter) && <WiredSpacer height={style.sectionSpacing} />}
        </Box>
    ));

    return (
        <WiredStyleProvider style={style}>
            <Frame
                id={id}
                variant="3"
                caption={title}
                tintColor={style.frameColor}
                dropShadow={{ distance: 4, alpha: 0.35, blur: 4 }}
                resizeDirection="none"
                rememberPosition={rememberLocation}
                centered={!openOffset && !xOffsetFromCenter}
                defaultPosition={centeredAt}
                keepFullHeightVisible={scroll === 'desktop'}
                onClose={onClose}
                // The template's `margin_*` vars move the content.
                margins={[ FRAME_MARGIN_SIDE, FRAME_MARGIN_TOP, FRAME_MARGIN_SIDE, FRAME_MARGIN_BOTTOM ]}
                // The list's height plus the top and bottom margins, the limits pinned to it so no
                // skin minimum clamps it.
                fitContent="height"
                layout={{ position: 'absolute', width, minWidth: width, minHeight: 0 }}
            >
                <Box layout={{ position: 'absolute', left: 0, top: 0, flexDirection: 'column', alignItems: 'stretch', width: contentWidth }}>
                    {scroll
                        ? (
                                <WiredScrollList
                                    minHeight={minHeight}
                                    maxHeight={maxHeight}
                                    spacing={0}
                                >
                                    {list}
                                </WiredScrollList>
                            )
                        : list}
                    {stickyFooter && (
                        <Box
                            ref={setFooterNode}
                            layout={{ flexDirection: 'column', alignItems: 'stretch', flexShrink: 0 }}
                        >
                            {stickyFooter}
                        </Box>
                    )}
                </Box>
            </Frame>
        </WiredStyleProvider>
    );
};
