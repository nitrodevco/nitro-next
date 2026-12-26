/**
 * The speaker's face in a chat bubble, as `ChatBubbleFactory` draws it: an avatar's head with the chest
 * colour that tints the style's colour layer, or a pet's face. One render each - who keeps it, and for
 * how long, is the caller's (nitro-react's `useChatAvatarHead` and `useChatPetFace` cache them for every
 * bubble; Nitro Studio's previews draw one at a time).
 *
 * Unlike the other chat modules this one needs the renderer: Nitro Studio's Chat bubbles page, which
 * loads neither Pixi nor the room engine, imports those one by one and leaves this out.
 */
import { AvatarFigurePartType, AvatarGenderType, AvatarScaleType, AvatarSetType, IGetImageListener, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { GetAvatarRenderManager, PetFigureData, renderPetFigureTexture, TexturePool, TextureUtils } from '@nitrodevco/nitro-renderer';
import type { RenderTexture, Texture } from 'pixi.js';

import { destroyOwnedTexture } from '../utils/destroyOwnedTexture';
import { chatPetFaceScale } from './ChatConstants';

/** Flash rendered the "small" head as the large head at half size when zoom was enabled - which it always is here (64px room scale). */
const CHAT_HEAD_SCALE = 0.5;

export interface ChatHeadRender {
    /** The head, from the texture pool: whoever shows it gives it back (`TexturePool.releaseTexture`). None while the figure downloads. */
    texture: RenderTexture | undefined;
    /** The figure's chest colour - the "normal" bubble style is tinted with it. */
    chestColor: number | undefined;
    /** The figure's libraries are still downloading: there is no head yet, and `onReady` says when to draw it again. */
    placeholder: boolean;
}

/** `ChatBubbleFactory.getUserImage`: a figure's head at chat size and its chest colour; `undefined` for one the renderer cannot draw. */
export const renderChatHead = (figure: string, gender: AvatarGenderType, onReady: () => void): ChatHeadRender | undefined => {
    const avatarImage = GetAvatarRenderManager().createAvatarImage(figure, AvatarScaleType.Large, gender, { resetFigure: onReady }, { resetEffect: onReady });

    if (!avatarImage) return undefined;

    const texture = avatarImage.getCroppedImage(AvatarSetType.Head, false, CHAT_HEAD_SCALE);
    const chestColor = avatarImage.getPartColor(AvatarFigurePartType.Chest)?.rgb;
    const placeholder = avatarImage.isPlaceholder();

    avatarImage.dispose();

    if (placeholder && texture) TexturePool.releaseTexture(texture);

    return { texture: placeholder ? undefined : texture, chestColor, placeholder };
};

/** `ChatBubbleFactory.getPetImage`'s direction, in degrees: facing direction 2. */
const CHAT_PET_DIRECTION = 90;

/** The one pet type `ChatBubbleFactory.getPetImage` draws whole (the cow). */
const FULL_BODY_CHAT_PET_TYPE = 35;

/** The engine's picture without its empty edges, reduced where a bubble would leave only its legs; the picture itself is let go. */
const reducePetPicture = (picture: Texture): RenderTexture | undefined => {
    const bounds = TextureUtils.getDrawnBounds(picture);
    const face = bounds.width ? TextureUtils.createReducedTexture(picture, chatPetFaceScale(bounds.width, bounds.height), bounds) : undefined;

    destroyOwnedTexture(picture);

    return face;
};

/**
 * `ChatBubbleFactory.getPetImage`: a pet's head - the cow whole - at chat size, from the texture pool:
 * whoever shows it owns it. A pet still downloading answers the engine's placeholder, and `listener`
 * gets the finished face (`textureReady`), which is its own as well.
 *
 * Not as Flash has it:
 * - Flash asks the room engine for its 32px graphics. Only the 64px ones are published, so those are
 *   drawn at their own size. A bubble keeps the bottom rows of a face too tall for it, which would
 *   leave a cow its legs, so a picture it would cut half of is reduced to fit (`chatPetFaceScale`).
 * - The picture is cut to what is drawn on it. Flash's `RoomObjectSpriteVisualization.boundingRectangle`
 *   measures from the object's origin when the first layer, here the hidden body, has no bitmap, so a
 *   head came with empty rows under it. Habbo's JavaScript client measures only the layers that have one.
 */
export const renderChatPetFace = async (figure: PetFigureData, posture: string, listener: IGetImageListener): Promise<RenderTexture | undefined> => {
    const picture = await renderPetFigureTexture(figure, {
        direction: CHAT_PET_DIRECTION,
        scale: RoomGeometryScaleType.ZoomedIn,
        posture,
        headOnly: figure.typeId !== FULL_BODY_CHAT_PET_TYPE,
        listener: {
            imageReady: image => listener.imageReady(image),
            imageFailed: () => listener.imageFailed(),
            textureReady: (finished) => {
                const face = reducePetPicture(finished);

                if (face) listener.textureReady?.(face);
                else listener.imageFailed();
            },
        },
    });

    return picture && reducePetPicture(picture);
};
