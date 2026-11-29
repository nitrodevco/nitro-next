/**
 * A pet's picture in an inventory bitmap - `PetsView.getPetImage` copied into the bitmap's centre
 * (`PetsGridItem.setPetImage`, `updatePreview`): the figure's custom parts from the packet's flat
 * triples, the direction turned into degrees (`* 45`), and a monster plant in the growth posture its
 * level names. A thumb is the head alone but for the types `PetsGridItem` draws whole. Build 116's preview draws a picture larger than its bitmap scaled down to it (`fit`);
 * the thumbs still copy theirs as it is, cut off at the bitmap's edges.
 */
import { IPetCustomPart } from '@nitrodevco/nitro-api';

import { InventoryPet } from '#base/context/inventory';
import { usePetImageTexture } from '#base/hooks';
import { Box, ThemeImage } from '#base/theme';
import { getMonsterPlantPosture } from '#base/utils';

/** `getPetImage`'s `new Vector3d(direction * 45)`. */
const DEGREES_PER_DIRECTION = 45;

/** `PetsView.getPetImage`'s figure: the flat triples the packet carries, as the image request wants them. */
const getPetImageRequest = (pet: InventoryPet, direction: number, headOnly: boolean) => {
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
    /** `getPetImage`'s third argument turned round: the head alone, as most thumbs are drawn. */
    headOnly?: boolean;
    /**
     * `getPetImage`'s scale 32: the 64 render drawn at half its size, since only the 64 graphics are
     * published.
     */
    halfSize?: boolean;
}

/** A scale-32 picture's size against the 64 render it is drawn from. */
const HALF_SIZE = 0.5;

/** `setPetImage` / `updatePreview`: the render copied into the bitmap's centre. */
export const InventoryPetImage = ({ pet, direction, width, height, fit = false, headOnly = false, halfSize = false }: InventoryPetImageProps) => {
    const texture = usePetImageTexture(getPetImageRequest(pet, direction, headOnly));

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

    const imageWidth = halfSize ? Math.round(texture.width * HALF_SIZE) : texture.width;
    const imageHeight = halfSize ? Math.round(texture.height * HALF_SIZE) : texture.height;

    // `copyPixels` into a bitmap of the window's size: what falls outside it is cut off.
    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
            <ThemeImage
                texture={texture}
                width={imageWidth}
                height={imageHeight}
                layout={{ position: 'absolute', left: Math.trunc((width / 2) - (imageWidth / 2)), top: Math.trunc((height / 2) - (imageHeight / 2)) }}
            />
        </Box>
    );
};
