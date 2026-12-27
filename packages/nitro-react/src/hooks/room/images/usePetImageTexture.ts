import { RoomGeometryScaleType, Vector3d } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader, GetRoomEngine, petImageValue } from '@nitrodevco/nitro-renderer';
import { Texture } from 'pixi.js';

import { PetImageRequest } from '#base/context/catalog';

import { useOwnedEngineTexture } from './useRoomEngineTexture';

/**
 * A pet render as the texture the engine drew into. Until the pet's library has downloaded the
 * engine draws its placeholder. `onImageReady` runs when the finished render arrives, and the pet
 * widgets re-initialise on it, since the pet's palettes only exist once its library is in.
 *
 * The textures' life cycle is `useOwnedEngineTexture`'s.
 */
export const usePetImageTexture = (request: PetImageRequest | undefined, onImageReady?: () => void): Texture | undefined => {
    const type = request ? GetRoomContentLoader().getPetNameForType(request.typeId) : undefined;
    const value = request ? petImageValue(request.typeId, request.paletteId, request.color, request.headOnly ?? false, request.customParts) : '';
    const direction = request?.direction ?? 0;
    // A monster plant is drawn at the growth stage its level names.
    const posture = request?.posture ?? '';
    const scale = request?.scale ?? RoomGeometryScaleType.ZoomedIn;
    const key = type ? JSON.stringify([ type, value, direction, posture, scale ]) : undefined;

    return useOwnedEngineTexture(key, listener => GetRoomEngine().getGenericRoomObjectTexture(
        type ?? '',
        value,
        new Vector3d(direction),
        scale,
        listener,
        undefined,
        undefined,
        undefined,
        undefined,
        posture || undefined,
    ), { onTextureReady: onImageReady });
};
