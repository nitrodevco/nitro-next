/**
 * The product pictures taken by name or url rather than rendered, shared by `CatalogProductIconView`
 * and `CatalogOfferImageView`.
 */
import { FurnitureTypeEnum, IProduct } from '@nitrodevco/nitro-api';
import { GetRoomEngine, RoomContentLoader } from '@nitrodevco/nitro-renderer';

import { LayoutImage } from '#base/theme';

export const SUBSCRIPTION_PRODUCT_ICON = LayoutImage('habbo-catalog-com/icon_hc.png');

export const pixelEffectIcon = (classId: number) => LayoutImage(`habbo-inventory-com/fx_icon_${classId}.png`);

/** The catalogue picture a floor, wallpaper or landscape product shows, or `undefined` for an engine icon. */
const wallProductPictureName = (className: string, extraParam: string) => {
    switch (className) {
        case 'floor':
            return [ 'th', className, extraParam ].join('_');
        case 'wallpaper':
            return [ 'th', 'wall', extraParam ].join('_');
        case 'landscape':
            return [ 'th', className, (extraParam || '').replace('.', '_'), '001' ].join('_');
    }

    return undefined;
};

/**
 * What a floor or wall product's engine icon shows until it has loaded: the room content loader's
 * placeholder (`place_holder`, `wall_place_holder`). `undefined` for a product whose picture is not
 * an engine icon.
 */
export const getFurniProductIconPlaceholder = (product: IProduct): string | undefined => {
    switch (product.productType) {
        case FurnitureTypeEnum.Floor:
            return `${RoomContentLoader.PLACE_HOLDER}_icon_a`;
        case FurnitureTypeEnum.Wall:
            if (product.furnitureData && wallProductPictureName(product.furnitureData.className, product.extraParam)) return undefined;

            return `${RoomContentLoader.PLACE_HOLDER_WALL}_icon_a`;
    }

    return undefined;
};

/** The url of a floor or wall product's icon, or of its `th_*` catalogue picture. */
export const getFurniProductIconUrl = (product: IProduct, catalogAssetUrl: string) => {
    switch (product.productType) {
        case FurnitureTypeEnum.Floor:
            return GetRoomEngine().getFurnitureFloorIconUrl(product.classId);
        case FurnitureTypeEnum.Wall: {
            const picture = product.furnitureData ? wallProductPictureName(product.furnitureData.className, product.extraParam) : undefined;

            if (picture) return `${catalogAssetUrl}/${picture}.png`;

            return GetRoomEngine().getFurnitureWallIconUrl(product.classId, product.extraParam);
        }
    }

    return '';
};
