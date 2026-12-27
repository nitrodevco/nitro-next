import { IPurchasableOffer, RoomGeometryScaleType, Vector3d } from '@nitrodevco/nitro-api';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';
import { useRef, useState } from 'react';

import { requestSelectedItemToMover } from '#base/commands';
import { CatalogWidgetEventEnum, CatalogWidgetUpdateRoomPreviewEvent, useCatalogStoreApi } from '#base/context/catalog';
import { useCatalogWidgetEvent, useRoomEngineTexture } from '#base/hooks';
import { Box } from '#base/theme';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/** The wall item drawn over the room and cut into its wall. */
const PREVIEW_WINDOW_TYPE = 'window_double_default';
/** How far the room is moved from the bitmap's centre. */
const ROOM_OFFSET_X = -45;
const ROOM_OFFSET_Y = 20;
/** The size of `catalog_floor_preview_example` in `layout_spaces_new`, which the room is centred by. */
const PREVIEW_WIDTH = 360;
const PREVIEW_HEIGHT = 240;

/**
 * The spaces page's room preview (`RoomPreviewCatalogWidget`): the chosen floor, wall and landscape,
 * with a window, drawn into `catalog_floor_preview_example`. A picture still downloading fills in
 * when the engine calls back. The layout's other two bitmaps name no asset and draw nothing.
 *
 * Dragging from the preview places the selected offer, and a drop in the room buys it.
 */
export const CatalogRoomPreviewWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ preview, setPreview ] = useState<CatalogWidgetUpdateRoomPreviewEvent | undefined>(undefined);
    const offer = useRef<IPurchasableOffer | undefined>(undefined);
    const pressed = useRef(false);
    const store = useCatalogStoreApi();

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.UPDATE_ROOM_PREVIEW, event => setPreview(event));

    // The offer a drag would place.
    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, (event) => {
        offer.current = event.offer;
    });

    const onPointerOut = () => {
        if (!pressed.current || !offer.current) return;

        pressed.current = false;

        requestSelectedItemToMover(store, {
            // The page's purchase flow buys what was dropped.
            onDragAndDropDone: (placed, userName) => {
                if (placed) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.INIT_PURCHASE, enableBuyAsGift: false, userName });
            },
        }, offer.current);
    };

    const key = preview ? `${preview.floorType}\n${preview.wallType}\n${preview.landscapeType}\n${preview.tileSize}` : undefined;
    const scale = (preview?.tileSize ?? RoomGeometryScaleType.ZoomedIn);

    const room = useRoomEngineTexture(key, listener => GetRoomEngine().getRoomTexture(preview?.floorType, preview?.wallType, preview?.landscapeType, scale, listener, PREVIEW_WINDOW_TYPE));
    const windowImage = useRoomEngineTexture(key, listener => GetRoomEngine().getGenericRoomObjectTexture(PREVIEW_WINDOW_TYPE, '', new Vector3d(180, 0, 0), scale, listener));

    const ready = !!room && !!windowImage;
    const roomX = Math.trunc(((PREVIEW_WIDTH - (room?.width ?? 0)) / 2) + ROOM_OFFSET_X);
    const roomY = Math.trunc(((PREVIEW_HEIGHT - (room?.height ?? 0)) / 2) + ROOM_OFFSET_Y);
    const windowX = Math.trunc((PREVIEW_WIDTH / 2) + ROOM_OFFSET_X) + 1;
    const windowY = Math.trunc((PREVIEW_HEIGHT / 2) + ROOM_OFFSET_Y - (windowImage?.height ?? 0)) + 44;

    useCatalogWidgetView({
        bindings: {
            catalog_floor_preview_example: {
                onPointerDown: () => {
                    pressed.current = true;
                },
                onPointerUp: () => {
                    pressed.current = false;
                },
                onPointerOut,
                children: ready && (
                    <Box layout={{ position: 'absolute', left: 0, width: PREVIEW_WIDTH, top: 0, height: PREVIEW_HEIGHT, overflow: 'hidden' }}>
                        <pixiSprite
                            texture={room}
                            layout={{ position: 'absolute', left: roomX, top: roomY, width: room.width, height: room.height }}
                        />
                        <pixiSprite
                            texture={windowImage}
                            layout={{ position: 'absolute', left: windowX, top: windowY, width: windowImage.width, height: windowImage.height }}
                        />
                    </Box>
                ),
            },
        },
    });

    return null;
};
