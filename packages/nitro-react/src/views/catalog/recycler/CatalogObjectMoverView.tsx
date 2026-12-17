/**
 * Flash's `CatalogObjectMover` for the recycler page: while an item is on its way into the room
 * (the room's `OBJECT_PLACE` selection) and the pointer is over the catalogue window, the item's
 * icon follows it on the desktop, above every window, and the room's own mover icon is hidden
 * (`setObjectMoverIconSpriteVisible(false)`). It goes when the pointer leaves the window, and when
 * the item is let go over a slot (`resetIcon`: nothing is selected any more).
 *
 * Mounted by the recycler widget, inside the catalogue window, whose own pointer events it hears
 * (`onMainContainerEvent` on the widget's window and every parent). The icon's container is moved
 * onto the window desktop after mount and handed back before unmount, as `FloatingPopup` does.
 */
import { RoomObjectOperationType } from '@nitrodevco/nitro-api';
import { Container, FederatedPointerEvent } from 'pixi.js';
import { useLayoutEffect, useRef, useState } from 'react';

import { getRoom, useRoomStore } from '#base/context/room';
import { Box, getWindowLayer, useLatest, useTextureFromUrl } from '#base/theme';

import { getRecyclerItemIconUrl } from './recyclerItemIcon';

/** Above every frame (from 100) and level with the floating popups, below the tooltips (100000). */
const MOVER_Z_INDEX = 90000;

export const CatalogObjectMoverView = () => {
    const selectedObject = useRoomStore(x => x.selectedObject);
    const [ pointer, setPointer ] = useState<{ x: number; y: number }>();
    const hostRef = useRef<Container>(null);
    const overlayRef = useRef<Container>(null);

    const placing = (selectedObject?.operation === RoomObjectOperationType.OBJECT_PLACE) ? selectedObject : undefined;
    const texture = useTextureFromUrl((placing && getRecyclerItemIconUrl(placing.category, placing.typeId, placing.instanceData)) || undefined);

    const placingRef = useLatest(placing);

    useLayoutEffect(() => {
        const host = hostRef.current;
        const overlay = overlayRef.current;
        const desktop = getWindowLayer();

        if (!host || !overlay || !desktop) return;

        let catalogWindow: Container = host;

        while (catalogWindow.parent && (catalogWindow.parent !== desktop)) catalogWindow = catalogWindow.parent;

        const onMove = (event: FederatedPointerEvent) => {
            if (!placingRef.current) return;

            getRoom()?.setRoomOverlayIconSpriteVisibility(false);
            setPointer({ x: event.global.x, y: event.global.y });
        };

        const onLeave = () => setPointer(undefined);

        desktop.addChild(overlay);
        catalogWindow.on('pointermove', onMove);
        catalogWindow.on('pointerleave', onLeave);

        return () => {
            catalogWindow.off('pointermove', onMove);
            catalogWindow.off('pointerleave', onLeave);

            if (!host.destroyed && !overlay.destroyed) host.addChild(overlay);
        };
    }, [ placingRef ]);

    return (
        <Box
            ref={hostRef}
            eventMode="none"
            layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
        >
            <Box
                ref={overlayRef}
                zIndex={MOVER_Z_INDEX}
                eventMode="none"
                layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
            >
                {placing && pointer && texture && (
                    <pixiSprite
                        texture={texture}
                        x={Math.round(pointer.x) - Math.round(texture.width / 2)}
                        y={Math.round(pointer.y) - Math.round(texture.height / 2)}
                        eventMode="none"
                    />
                )}
            </Box>
        </Box>
    );
};
