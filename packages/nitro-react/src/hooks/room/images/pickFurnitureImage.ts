import { IGetImageListener, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { Texture } from 'pixi.js';

import { destroyOwnedTexture } from '#base/utils/destroyOwnedTexture';

export interface FurnitureImageSize {
    width: number;
    height: number;
}

type DrawFurniture = (scale: RoomGeometryScaleType, listener?: IGetImageListener) => Promise<Texture | undefined>;

/**
 * `InfoStandWidgetHandler.handleGetFurniInfoMessage`'s choice of picture: the furni at 64, or at
 * scale 1 - its icon - where that has no picture or one larger than `maxSize`. A furni whose asset
 * was still downloading is judged again once `listener` would get its finished picture.
 */
export const pickFurnitureImage = async (draw: DrawFurniture, maxSize: FurnitureImageSize, listener: IGetImageListener): Promise<Texture | undefined> => {
    const pick = async (picture: Texture | undefined) => {
        if (picture && (picture.width <= maxSize.width) && (picture.height <= maxSize.height)) return picture;

        if (picture) destroyOwnedTexture(picture);

        return draw(RoomGeometryScaleType.Icon);
    };

    const pickLate = (picture: Texture | undefined) => void pick(picture).then((picked) => {
        if (picked) listener.textureReady?.(picked);
        else listener.imageFailed();
    });

    return pick(await draw(RoomGeometryScaleType.ZoomedIn, { imageReady: () => { }, imageFailed: () => pickLate(undefined), textureReady: pickLate }));
};
