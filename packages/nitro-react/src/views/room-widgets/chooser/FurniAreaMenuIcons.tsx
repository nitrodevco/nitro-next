/**
 * The furni area menu's icons for the room's units. Each tells the row once it has its image, which
 * hides the row's `placeholder`.
 *
 * - A user's or a bot's face: the face window of the head image, drawn at zoom 1, so centred in the
 *   box and cut by it. Nothing while the figure's libraries are still loading; it is asked again
 *   when they land.
 * - A pet's (any other unit's) room object image: scaled down to fit the box and never up, as a
 *   furni icon is.
 */
import { RoomGeometryScaleType, Vector3d } from '@nitrodevco/nitro-api';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';
import { useEffect } from 'react';

import { useRoomEngineTexture } from '#base/hooks';
import { Box, ThemeImage, useAvatarImageTexture, useLatest } from '#base/theme';

/** The head image's direction, and the face window's place and size in it. */
const FACE_DIRECTION = 3;
const FACE_X = 21;
const FACE_Y = 30;
const FACE_SIZE = 50;

interface FurniAreaMenuIconProps {
    /** `furni_icon`'s box. */
    width: number;
    height: number;
    /** The image is in. */
    onShown: () => void;
}

export interface FurniAreaMenuFaceProps extends FurniAreaMenuIconProps {
    figure: string;
}

export const FurniAreaMenuFace = ({ figure, width, height, onShown }: FurniAreaMenuFaceProps) => {
    const { texture, placeholder } = useAvatarImageTexture(figure, undefined, { headOnly: true, direction: FACE_DIRECTION });
    const shown = !!texture && !placeholder;
    const onShownRef = useLatest(onShown);

    useEffect(() => {
        if (shown) onShownRef.current();
    }, [ shown, texture ]);

    if (!shown) return null;

    // The face's 50x50 bitmap sits at the box's pivot, `int((box - 50) / 2)`, the head image under it.
    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
            <ThemeImage
                texture={texture}
                layout={{ position: 'absolute', left: Math.trunc((width - FACE_SIZE) / 2) - FACE_X, top: Math.trunc((height - FACE_SIZE) / 2) - FACE_Y }}
            />
        </Box>
    );
};

export interface FurniAreaMenuObjectImageProps extends FurniAreaMenuIconProps {
    objectType: string;
    figure: string;
}

export const FurniAreaMenuObjectImage = ({ objectType, figure, width, height, onShown }: FurniAreaMenuObjectImageProps) => {
    const texture = useRoomEngineTexture(`${objectType}|${figure}`, listener => GetRoomEngine().getGenericRoomObjectTexture(objectType, figure, new Vector3d(180), RoomGeometryScaleType.ZoomedIn, listener));
    const onShownRef = useLatest(onShown);

    useEffect(() => {
        if (texture) onShownRef.current();
    }, [ texture ]);

    if (!texture) return null;

    const zoom = Math.min(1, width / texture.width, height / texture.height);

    return (
        <ThemeImage
            texture={texture}
            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center', zoomX: zoom, zoomY: zoom }}
            layout={{ position: 'absolute', left: 0, top: 0, width, height }}
        />
    );
};
