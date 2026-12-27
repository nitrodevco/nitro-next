import { AvatarGenderType, FurnitureTypeEnum, IObjectData, IPurchasableOffer, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';

import { GetChatStyleLibrary } from '#base/chat';
import { habbiconPreviewAssetName } from '#base/commands';
import { PetImageRequest } from '#base/context/catalog';
import { useCatalogOfferActions, useFurnitureImageTexture, usePetImageTexture } from '#base/hooks';
import { LayoutImage, ThemeImage, useAvatarImageTexture } from '#base/theme';
import { PRODUCT_IMAGES } from '#base/utils';

import { pixelEffectIcon, SUBSCRIPTION_PRODUCT_ICON } from './catalogProductIcons';

/**
 * The `PRODUCT_IMAGES` pictures the client ships, by picture name. Flash draws a listed offer's
 * picture only when its asset library has it, else the product. The `ctlg_pic_*` pictures are in no
 * bundle of this revision, and `events_confirm_purchase` is a GIF the port's bundles cannot carry,
 * so for every listed offer but the snowwar tokens both draw the product.
 */
const SHIPPED_PRODUCT_IMAGES: Record<string, string> = {
    snowwar_tokens_10: LayoutImage('habbo-catalog-com/snowwar_tokens_10.png'),
};

/**
 * A rendered picture keeps its own size and is cut by the box around it, as in Flash. `ThemeImage`
 * states that size: a sprite left to be measured keeps the loading placeholder's box for a few
 * frames, which shows the finished picture off centre.
 */
const PICTURE_LAYOUT = { flexShrink: 0 } as const;

export interface CatalogOfferImageViewProps {
    offer: IPurchasableOffer;
    stuffData?: IObjectData;
    /** The pets widgets' pet picture, rendered here and shown instead of the product's. */
    previewImage?: PetImageRequest;
}

/**
 * The product picture of the purchase confirmation. It is the offer's `PRODUCT_IMAGES` picture when
 * one ships, else `previewImage`, else a picture by product type. An offer with no product (a game
 * token offer) then shows nothing.
 *
 * Not exact: Flash renders the floor furni with the purchase's stuff data and the bot waving; the
 * port's furni texture takes no stuff data and its avatar texture no actions, so the furni shows its
 * default state and the bot stands.
 */
export const CatalogOfferImageView = ({ offer, previewImage }: CatalogOfferImageViewProps) => {
    const { getOfferProduct } = useCatalogOfferActions();
    // The one product the offer is about.
    const product = getOfferProduct(offer);
    const shippedImage = SHIPPED_PRODUCT_IMAGES[PRODUCT_IMAGES[offer.localizationId] ?? ''];
    const productType = product?.productType;
    const isFurni = !shippedImage && !previewImage && ((productType === FurnitureTypeEnum.Floor) || (productType === FurnitureTypeEnum.Wall));

    // A poster is drawn as its own `poster<id>`.
    const furniType = (product?.furnitureData && isFurni)
        ? ((productType === FurnitureTypeEnum.Wall) ? GetRoomContentLoader().getFurnitureWallNameForTypeId(product.furnitureData.id, product.extraParam || undefined) : product.furnitureData.className)
        : undefined;

    const { texture } = useFurnitureImageTexture(
        furniType,
        product?.furnitureData && isFurni ? product.furnitureData.colorIndex : undefined,
        2,
        RoomGeometryScaleType.ZoomedIn,
        (isFurni && product) ? parseInt(product.extraParam) : undefined,
    );
    const petTexture = usePetImageTexture(shippedImage ? undefined : previewImage);
    const bot = useAvatarImageTexture((!shippedImage && !previewImage && (productType === FurnitureTypeEnum.Robot)) ? product?.extraParam : undefined, AvatarGenderType.Male, { direction: 3 });

    if (shippedImage) {
        return (
            <ThemeImage
                src={shippedImage}
                bitmap={{ stretchedX: false, stretchedY: false }}
            />
        );
    }

    if (!product) return null;

    if (previewImage) {
        if (!petTexture) return null;

        return (
            <ThemeImage
                texture={petTexture}
                layout={PICTURE_LAYOUT}
            />
        );
    }

    switch (product.productType) {
        case FurnitureTypeEnum.Floor:
        case FurnitureTypeEnum.Wall:
            if (!texture) return null;

            return (
                <ThemeImage
                    texture={texture}
                    layout={PICTURE_LAYOUT}
                />
            );
        case FurnitureTypeEnum.Effect:
            return (
                <ThemeImage
                    src={pixelEffectIcon(product.classId)}
                    bitmap={{ stretchedX: false, stretchedY: false }}
                />
            );
        case FurnitureTypeEnum.HabboClub:
            return (
                <ThemeImage
                    src={SUBSCRIPTION_PRODUCT_ICON}
                    bitmap={{ stretchedX: false, stretchedY: false }}
                />
            );
        case FurnitureTypeEnum.ChatStyle: {
            const preview = GetChatStyleLibrary().getStyle(parseInt(product.extraParam))?.selectorPreviewTexture;

            if (!preview) return null;

            return (
                <ThemeImage
                    texture={preview}
                    layout={PICTURE_LAYOUT}
                />
            );
        }
        case FurnitureTypeEnum.Robot:
            if (!bot.texture) return null;

            return (
                <ThemeImage
                    texture={bot.texture}
                    layout={PICTURE_LAYOUT}
                />
            );
        case FurnitureTypeEnum.Habbicon:
            return (
                <ThemeImage
                    src={habbiconPreviewAssetName(parseInt(product.extraParam))}
                    bitmap={{ stretchedX: false, stretchedY: false }}
                />
            );
    }

    return null;
};
