/**
 * A modal dialog (`ModalDialog`): everything under it is darkened to a quarter and takes no clicks.
 *
 * Flash darkens a still snapshot. We lay a black fill at alpha 0.75 over the stage, which gives the
 * same colours (where nothing draws, the page's black `body` shows), but the room and windows
 * underneath keep animating. Only the newest modal draws its background, over the older modals'
 * dialogs, as in Flash's composite. A dragged dialog keeps its offset from the centre on a stage
 * resize, where Flash centres it again.
 *
 * `ModalLayer` is Flash's window context 3: mount it once in the window layer, above every window
 * and floating popup and under the tooltip layer. A `ModalDialog` can be rendered anywhere; its
 * container is moved into that layer after mount and handed back before React unmounts it. A
 * `FloatingPopup` opened from inside the dialog stays in that modal's container, above it.
 */
import { Container } from 'pixi.js';
import { ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import { Box } from './Box';
import { useChildBounds, useLayoutSize, useRevealWhenSettled } from './hooks';
import { ColorLayer } from './layer';
import { getModalLayer, getModalStack, markModalDialogContainer, pushModal, removeModal, setModalLayer, subscribeModalLayer, WindowPlacedContext } from './utils';

/** Above every frame (from 100 up) and floating popup (90000), below the tooltip layer (100000). */
const MODAL_Z_INDEX = 95000;

/** Flash darkens to 0.25 of the colour; a black fill at this alpha does the same. */
const BACKDROP_ALPHA = 1 - 0.25;

/**
 * The full-screen layer modal containers go in. Mount once, in the window layer, after the windows
 * it should cover.
 */
export const ModalLayer = () => {
    const attach = useCallback((node: Container | null) => {
        setModalLayer(node);
    }, []);

    return (
        <Box
            ref={attach}
            zIndex={MODAL_Z_INDEX}
            sortableChildren={true}
            eventMode="passive"
            layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
        />
    );
};

export interface ModalDialogProps {
    /** The dialog, usually a `Frame`. It is centred, so give it no position. */
    children?: ReactNode;
}

export const ModalDialog = ({ children }: ModalDialogProps) => {
    const id = useId();
    const layer = useSyncExternalStore(subscribeModalLayer, getModalLayer);
    const stack = useSyncExternalStore(subscribeModalLayer, getModalStack);
    const hostRef = useRef<Container>(null);
    const modalRef = useRef<Container>(null);
    const [ dialogNode, setDialogNode ] = useState<Container | null>(null);
    const stage = useLayoutSize(layer);
    const dialog = useChildBounds(dialogNode);
    const order = stack.indexOf(id);
    const isNewest = (order >= 0) && (order === (stack.length - 1));
    // Centred, truncated to whole pixels as in Flash.
    const x = dialog ? Math.trunc((stage.width / 2) - (dialog.right / 2)) : 0;
    const y = dialog ? Math.trunc((stage.height / 2) - (dialog.bottom / 2)) : 0;
    // Shown once laid out and centred.
    const revealed = useRevealWhenSettled(dialogNode, () => {
        const computed = dialogNode?.layout?.computedLayout;

        return !!dialog && !!computed && (computed.left === x) && (computed.top === y);
    });

    useEffect(() => {
        pushModal(id);

        return () => removeModal(id);
    }, [ id ]);

    useLayoutEffect(() => {
        const host = hostRef.current;
        const modal = modalRef.current;

        if (!layer || !host || !modal) return;

        markModalDialogContainer(modal, true);
        layer.addChild(modal);

        return () => {
            markModalDialogContainer(modal, false);

            if (!host.destroyed && !modal.destroyed) host.addChild(modal);
        };
    }, [ layer ]);

    return (
        <Box
            ref={hostRef}
            layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
        >
            <Box
                ref={modalRef}
                zIndex={Math.max(0, order)}
                sortableChildren={true}
                renderable={revealed}
                eventMode="passive"
                layout={{ position: 'absolute', left: 0, top: 0, width: stage.width, height: stage.height }}
            >
                <Box
                    visible={isNewest}
                    eventMode="static"
                    layout={{ position: 'absolute', left: 0, top: 0, width: stage.width, height: stage.height }}
                >
                    <ColorLayer
                        color="#000000"
                        alpha={BACKDROP_ALPHA}
                    />
                </Box>
                {/* `pointerTransparent`: the frame inside is absolutely positioned (a window is never
                  * in a sibling's flow), so this box lays out 0x0 and its default hit area would
                  * prune every press on the dialog. The stage-sized container above still bounds it. */}
                <Box
                    ref={setDialogNode}
                    eventMode="passive"
                    pointerTransparent
                    layout={{ position: 'absolute', left: x, top: y }}
                >
                    {/*
                     * A `Frame` in here is this modal's window and stays in its container, rather
                     * than moving itself onto the window layer.
                     */}
                    <WindowPlacedContext.Provider value={true}>
                        {children}
                    </WindowPlacedContext.Provider>
                </Box>
            </Box>
        </Box>
    );
};
