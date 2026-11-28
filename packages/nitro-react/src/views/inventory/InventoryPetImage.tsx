/**
 * A pet's picture in an inventory bitmap - `PetsView.getPetImage` copied into the bitmap's centre
 * (`PetsGridItem.setPetImage`, `updatePreview`): the figure's custom parts from the packet's flat
 * triples, the direction turned into degrees (`* 45`), and a monster plant in the growth posture its
 * level names. Build 116's preview draws a picture larger than its bitmap scaled down to it (`fit`);
 * the thumbs still copy theirs as it is.
 */
import { IPetCustomPart } from '@nitrodevco/nitro-api';

import { InventoryPet } from '#base/context/inventory';
import { usePetImageTexture } from '#base/hooks';
import { getMonsterPlantPosture } from '#base/utils';

/** `getPetImage`'s `new Vector3d(direction * 45)`. */
const DEGREES_PER_DIRECTION = 45;

/** `PetsView.getPetImage`'s figure: the flat triples the packet carries, as the image request wants them. */
const getPetImageRequest = (pet: InventoryPet, direction: number) => {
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
    };
};

export interface InventoryPetImageProps {
    pet: InventoryPet;
    direction: number;
    width: number;
    height: number;
    /**
     * Build 116's `updatePreview`: the picture drawn at `Math.min(1, width / its width, height / its
     * height)` from the floored offset that centres it, in place of the plain copy to the centre.
     */
    fit?: boolean;
}

/** `setPetImage` / `updatePreview`: the render copied into the bitmap's centre. */
export const InventoryPetImage = ({ pet, direction, width, height, fit = false }: InventoryPetImageProps) => {
    const texture = usePetImageTexture(getPetImageRequest(pet, direction));

    if (!texture) return null;

    if (fit) {
        const scale = Math.min(1, width / texture.width, height / texture.height);

        return (
            <pixiSprite
                texture={texture}
                scale={scale}
                x={Math.floor((width - (texture.width * scale)) / 2)}
                y={Math.floor((height - (texture.height * scale)) / 2)}
                layout={false}
            />
        );
    }

    return (
        <pixiSprite
            texture={texture}
            anchor={0.5}
            x={Math.trunc(width / 2)}
            y={Math.trunc(height / 2)}
            layout={false}
        />
    );
};
