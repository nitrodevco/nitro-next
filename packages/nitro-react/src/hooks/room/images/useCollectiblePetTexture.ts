import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { PetFigureData, renderPetFigureTexture } from '@nitrodevco/nitro-renderer';
import { Texture } from 'pixi.js';

import { useOwnedEngineTexture } from './useRoomEngineTexture';

/** Southeast (2, so 90 degrees), the `pet_image` widget's default. */
export const COLLECTIBLE_PET_DIRECTION_DEFAULT = 90;
const PET_POSTURE = 'std';

/**
 * The `pet_image` window widget's render, taken as the texture the engine drew into. It needs no
 * room of the user's. The textures' life cycle is `useOwnedEngineTexture`'s.
 */
export const useCollectiblePetTexture = (figure: string | undefined, direction: number = COLLECTIBLE_PET_DIRECTION_DEFAULT): Texture | undefined => {
    const texture = useOwnedEngineTexture(figure ? `${figure}|${direction}` : undefined, listener => renderPetFigureTexture(new PetFigureData(figure ?? ''), { direction, scale: RoomGeometryScaleType.ZoomedIn, posture: PET_POSTURE, listener }));

    return figure ? texture : undefined;
};
