/** The image request for an inventory pet picture (`PetsView.getPetImage`). */
import { IPetCustomPart } from '@nitrodevco/nitro-api';

import { InventoryPet } from '#base/context/inventory';
import { getMonsterPlantPosture } from '#base/utils';

const DEGREES_PER_DIRECTION = 45;

/** Builds the request, with the packet's flat triples turned into the figure the image request wants. */
export const getInventoryPetImageRequest = (pet: InventoryPet, direction: number, headOnly: boolean) => {
    const customParts: IPetCustomPart[] = [];

    for (let index = 0; index < pet.figureData.customParts.length; index += 3) {
        customParts.push({ layerId: pet.figureData.customParts[index], partId: pet.figureData.customParts[index + 1], paletteId: pet.figureData.customParts[index + 2] });
    }

    return {
        typeId: pet.figureData.typeId,
        paletteId: pet.figureData.paletteId,
        color: parseInt(pet.figureData.color, 16) || 0,
        direction: direction * DEGREES_PER_DIRECTION,
        customParts: customParts.length ? customParts : undefined,
        posture: getMonsterPlantPosture(pet.figureData.typeId, pet.level),
        headOnly,
    };
};
