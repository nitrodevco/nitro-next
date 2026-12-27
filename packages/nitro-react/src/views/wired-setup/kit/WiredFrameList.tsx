/**
 * The elements between a wired frame's header and footer. It adds no box of its own: each child is a
 * `WiredFrameListItem` (every `WiredSection`, `WiredSplitter` and `WiredAlignCenter` is one when it
 * stands here), which places itself by its index:
 *
 * - `FramePreset`: every element is followed by a `sectionSpacing` spacer, so only the footer, the
 *   last preset, has none.
 * - `InnerBorderFramePreset`: the first element hides its splitter and has no spacer after it. Every
 *   later one is followed by a spacer, the last included.
 *
 * A spacer takes its element's `blendingBackgroundColor`.
 */
import { ReactNode, useState } from 'react';

import { WiredFrameListRegistry } from './WiredFrameListRegistry';
import { WiredFrameListReactContext } from './wiredKitContexts';

export interface WiredFrameListProps {
    innerBorder: boolean;
    spacing: number;
    children?: ReactNode;
}

export const WiredFrameList = ({ innerBorder, spacing, children }: WiredFrameListProps) => {
    const [ registry ] = useState(() => new WiredFrameListRegistry());

    return (
        <WiredFrameListReactContext.Provider value={{ registry, innerBorder, spacing }}>
            {children}
        </WiredFrameListReactContext.Provider>
    );
};
