/**
 * `PresetManager.createFramePreset` with a static width - a small window of the box's own style that a
 * preset opens on window context 1's desktop, beside the dialog (build 140: the trax pack picker, a
 * context menu condition). Its elements stand `sectionSpacing` apart (`FramePreset.createListView`),
 * and the window is as high as they need.
 *
 * Rendered while open, so it opens centred each time, where the build keeps the window and its place.
 */
import type { ReactNode } from 'react';

import { Box, Frame, WindowPlacedContext } from '#base/theme';

import { useWiredCaption } from './useWiredCaption';
import { WiredFlow } from './WiredFlow';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredPopupFrameProps {
    id: string;
    /** A literal or `${key}`. */
    title: string;
    width: number;
    onClose: () => void;
    children?: ReactNode;
}

export const WiredPopupFrame = ({ id, title, width, onClose, children }: WiredPopupFrameProps) => {
    const style = useWiredStyle();
    const caption = useWiredCaption();
    const frame = style.templates.frame;

    return (
        <WindowPlacedContext.Provider value={false}>
            <Frame
                id={id}
                variant={frame.variant}
                caption={caption(title)}
                tintColor={style.frameColor}
                dropShadow={frame.dropShadow}
                resizeDirection="none"
                rememberPosition={false}
                centered
                onClose={onClose}
                fitContent="height"
                margins={[ frame.marginLeft, frame.marginTop, frame.marginRight, frame.marginBottom ]}
                layout={{ width, minWidth: width }}
            >
                <Box layout={{ position: 'absolute', left: 0, top: 0, flexDirection: 'column', alignItems: 'stretch', gap: style.sectionSpacing, width: width - frame.marginLeft - frame.marginRight }}>
                    <WiredFlow direction="column">
                        {children}
                    </WiredFlow>
                </Box>
            </Frame>
        </WindowPlacedContext.Provider>
    );
};
