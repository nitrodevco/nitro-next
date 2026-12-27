import { CatalogPricingModelEnum, FurnitureSpecialType, IPetCustomPart, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';
import { useState } from 'react';

import { CatalogWidgetEventEnum, PetImageRequest } from '#base/context/catalog';
import { useConfigData, useTranslation } from '#base/context/system';
import { useCatalogWidgetEvent, usePetImageTexture } from '#base/hooks';
import { ThemeImage, useTemplateLibrary } from '#base/theme';
import { getOfferProduct } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { priceBoxItem } from './catalogPrice';

/** The horse the preview starts with, and the defaults a product fills in. */
const PET_TYPE_ID = 15;
const BREED = 1;
const COLOR = 0xffffff;
const PALETTE_ID = 2;
const PART_ID = -1;

/** The horse's mane and tail layers, which a shampoo draws in their master palettes. */
const HORSE_HAIR_LAYER = 2;
const HORSE_TAIL_LAYER = 3;

const PET_IMAGE_DIRECTION = 90;

/** The offer's pet with the product on, or nothing when it cannot be drawn. */
const getProductPetImage = (offer: IPurchasableOffer): PetImageRequest | undefined => {
    if ((offer.pricingModel !== CatalogPricingModelEnum.Single) && (offer.pricingModel !== CatalogPricingModelEnum.Multi)) return undefined;

    const furnitureData = getOfferProduct(offer)?.furnitureData;

    if (!furnitureData) return undefined;

    const params = furnitureData.customParams.split(' ');
    const petType = parseInt(params[0]) || 0;
    const loader = GetRoomContentLoader();
    const customParts: IPetCustomPart[] = [];
    const request = (paletteId: number): PetImageRequest => ({ typeId: petType, paletteId, color: COLOR, direction: PET_IMAGE_DIRECTION, customParts });

    switch (furnitureData.specialType) {
        case FurnitureSpecialType.PetShampoo: {
            if (params.length < 2) return undefined;

            const colour = loader.getPetColorResultsForTag(petType, params[1]).find(result => (result.breed === BREED));

            if (petType === PET_TYPE_ID) {
                const hair = loader.getPetDefaultPalette(petType, 'hair');
                const tail = loader.getPetDefaultPalette(petType, 'tail');

                customParts.push({ layerId: HORSE_HAIR_LAYER, partId: -1, paletteId: hair ? hair.id : -1 });
                customParts.push({ layerId: HORSE_TAIL_LAYER, partId: -1, paletteId: tail ? tail.id : -1 });
            }

            return request(colour ? colour.id : 0);
        }
        case FurnitureSpecialType.PetCustomPart: {
            if (params.length < 4) return undefined;

            const layers = params[1].split(',');
            const parts = params[2].split(',');
            const palettes = params[3].split(',');

            for (let index = 0; index < layers.length; index++) customParts.push({ layerId: parseInt(layers[index]) || 0, partId: parseInt(parts[index]) || 0, paletteId: parseInt(palettes[index]) || 0 });

            return request(PALETTE_ID);
        }
        case FurnitureSpecialType.PetCustomPartShampoo: {
            if (params.length < 3) return undefined;

            const layers = params[1].split(',');
            const palettes = params[2].split(',');

            for (let index = 0; index < layers.length; index++) customParts.push({ layerId: parseInt(layers[index]) || 0, partId: PART_ID, paletteId: parseInt(palettes[index]) || 0 });

            return request(PALETTE_ID);
        }
        case FurnitureSpecialType.PetSaddle:
            // Flash logs a short parameter list here and draws the saddle regardless.
            customParts.push({ layerId: parseInt(params[1]) || 0, partId: parseInt(params[2]) || 0, paletteId: parseInt(params[3]) || 0 });

            return request(PALETTE_ID);
        default:
            return undefined;
    }
};

/** The white horse shown before an offer is picked, with no custom parts. */
const INITIAL_PET_IMAGE: PetImageRequest = { typeId: PET_TYPE_ID, paletteId: PALETTE_ID, color: COLOR, direction: PET_IMAGE_DIRECTION };

/**
 * The pet customisation page's preview (`petPreviewWidget` in `layout_petcustomization`): the pet,
 * and the offer's name, description and price. It starts on a white horse and redraws on every
 * `SELECT_PRODUCT`.
 *
 * The product's `customParams` (`<pet type> ...`) say what the pet wears. A shampoo is the tagged
 * colour's palette for breed 1, and on the horse also its master mane and tail. A custom part, a
 * part shampoo or a saddle is custom parts laid over palette 2. An offer it cannot draw leaves the
 * picture empty.
 */
export const CatalogPetPreviewWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ offer, setOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const [ imageRequest, setImageRequest ] = useState<PetImageRequest | undefined>(INITIAL_PET_IMAGE);
    const petTexture = usePetImageTexture(imageRequest);
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();
    const t = useTranslation();

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, (event) => {
        setOffer(event.offer);
        setImageRequest(getProductPetImage(event.offer));
    });

    const productData = offer ? getOfferProduct(offer)?.productData : undefined;
    const name = offer ? (productData ? t(productData.name, productData.name) : t(offer.localizationId, offer.localizationId)) : '';
    const description = offer ? (productData ? t(productData.description, productData.description) : t(offer.localizationId, offer.localizationId)) : '';
    const priceBox = (templates && offer)
        ? priceBoxItem(templates, offer, { config, builder: page.isBuilderPage, placement: { reference: 'ctlg_teaserimg_1', dx: -6, top: true, dy: 6 } })
        : undefined;

    useCatalogWidgetView({
        bindings: {
            '': { added: priceBox ? [ priceBox ] : [] },
            ctlg_teaserimg_1: {
                asset: '',
                children: imageRequest && petTexture && (
                    <ThemeImage
                        texture={petTexture}
                        bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                        layout={{ position: 'absolute', left: 0, width: 360, top: 0, height: 240 }}
                    />
                ),
            },
            ctlg_product_name: { caption: name },
            ctlg_description: { caption: description },
        },
        // The description sits 5 under the name.
        arrange: offer
            ? ({ find }) => {
                    const productName = find('ctlg_product_name');
                    const productDescription = find('ctlg_description');

                    if (productName && productDescription) productDescription.setY(productName.y + productName.height + 5);
                }
            : undefined,
    });

    return null;
};
