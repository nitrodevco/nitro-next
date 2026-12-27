/**
 * One element of the frame's list (`WiredFrameList`). Inside one it renders its content, then its
 * spacer, `sectionSpacing` high and painted in `blendColor`. The first element under
 * `InnerBorderFramePreset` has no spacer and gets `splitterHidden`.
 *
 * A hidden element keeps its place and its index, and leaves the list together with its spacer. Its
 * content stays mounted, the way Flash keeps the hidden preset.
 *
 * Anywhere else it is only its content, and a hidden one renders nothing. The frame list's context
 * stops at the element, so what an element holds never counts as an element itself.
 *
 * `WiredSection`, `WiredSplitter` and `WiredAlignCenter` are items of their own; a view that puts
 * another kit component at its top level wraps it in one.
 */
import { Container } from 'pixi.js';
import { ReactNode, useContext, useLayoutEffect, useState, useSyncExternalStore } from 'react';

import { Box } from '#base/theme';

import { WiredFlow } from './WiredFlow';
import { WiredFrameListReactContext } from './wiredKitContexts';
import { WiredSpacer } from './WiredSpacer';

const subscribeNothing = () => () => {};

export interface WiredFrameListItemProps {
    /** A hidden element keeps its place and index. Default `true`. */
    visible?: boolean;
    /** A CSS colour for the spacer after the element. */
    blendColor?: string;
    /** The element; `splitterHidden` is true for the first one under `InnerBorderFramePreset`. */
    children: (splitterHidden: boolean) => ReactNode;
}

export const WiredFrameListItem = ({ visible = true, blendColor, children }: WiredFrameListItemProps) => {
    const list = useContext(WiredFrameListReactContext);
    const registry = list?.registry ?? null;
    const [ node, setNode ] = useState<Container | null>(null);
    const first = useSyncExternalStore(registry ? registry.subscribe : subscribeNothing, () => (registry !== null) && (node !== null) && (registry.first === node));

    useLayoutEffect(() => {
        if (!registry || !node) return;

        return registry.register(node);
    }, [ registry, node ]);

    if (!list) return visible ? children(false) : null;

    const leading = list.innerBorder && first;

    return (
        <Box
            ref={setNode}
            layout={{ flexDirection: 'column', alignItems: 'stretch', alignSelf: 'stretch', flexShrink: 0 }}
        >
            <WiredFrameListReactContext.Provider value={null}>
                <WiredFlow direction="column">
                    <Box
                        visible={visible}
                        layout={{ display: visible ? 'flex' : 'none', flexDirection: 'column', alignItems: 'stretch', flexShrink: 0 }}
                    >
                        {children(leading)}
                    </Box>
                    {!leading && visible && (
                        <WiredSpacer
                            height={list.spacing}
                            backgroundColor={blendColor}
                        />
                    )}
                </WiredFlow>
            </WiredFrameListReactContext.Provider>
        </Box>
    );
};
