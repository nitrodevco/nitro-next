/**
 * A pet's picture copied into the centre of an inventory bitmap (`PetsView.getPetImage`): custom
 * parts from the packet's flat triples, the direction as degrees (`* 45`), and a monster plant in
 * its level's growth posture. Thumbs are the head alone except for some types. A picture larger than
 * the bitmap is cut off, not scaled down.
 */
import { Texture } from 'pixi.js';

import { InventoryPet } from '#base/context/inventory';
import { usePetImageTexture } from '#base/hooks';
import { Box, ThemeImage, useTemplateWindowRect } from '#base/theme';

import { getInventoryPetImageRequest } from './inventoryPetImageRequest';

export interface InventoryPetImageProps {
    pet: InventoryPet;
    direction: number;
    /** The bitmap's size; left out, the laid-out size of the window the picture is drawn in. */
    width?: number;
    height?: number;
    /** The picture, where the caller has asked for it already (`getInventoryPetImageRequest`). */
    texture?: Texture;
    /** The head alone, as most thumbs are drawn. */
    headOnly?: boolean;
    /** Scale 32: the 64 render drawn at half its size, since only the 64 graphics are published. */
    halfSize?: boolean;
}

/** A scale-32 picture's size against the 64 render it is drawn from. */
const HALF_SIZE = 0.5;

export const InventoryPetImage = ({ pet, direction, width: givenWidth, height: givenHeight, texture: givenTexture, headOnly = false, halfSize = false }: InventoryPetImageProps) => {
    const ownTexture = usePetImageTexture(givenTexture ? undefined : getInventoryPetImageRequest(pet, direction, headOnly));
    const texture = givenTexture ?? ownTexture;
    const laidOut = useTemplateWindowRect();
    const width = givenWidth ?? laidOut?.width ?? 0;
    const height = givenHeight ?? laidOut?.height ?? 0;

    if (!texture || (width <= 0) || (height <= 0)) return null;

    const imageWidth = halfSize ? Math.round(texture.width * HALF_SIZE) : texture.width;
    const imageHeight = halfSize ? Math.round(texture.height * HALF_SIZE) : texture.height;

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
