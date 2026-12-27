import { IPurchasableOffer, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useConfigData } from '#base/context/system';
import { useCatalogWidgetEvent, useFurnitureImageTexture } from '#base/hooks';
import { ThemeImage, useTemplateLibrary } from '#base/theme';
import { getOfferProduct } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { priceBoxItem } from './catalogPrice';

/** The colour grid's three swatches, in the order its index picks the type. */
const TROPHY_COLOURS: readonly number[] = [ 16763904, 13421772, 13395456 ];
/** The trophy type of each colour index. */
const TROPHY_TYPES: readonly string[] = [ 'g', 's', 'b' ];
/** The preview's direction. */
const PREVIEW_DIRECTION = 2;

/**
 * The `g`, `s` or `b` after the last `_` of a trophy's localization id, or '' for none (and for
 * every `prizetrophy_2011_`).
 */
const getTrophyTypeFromProduct = (localizationId: string): string => {
    if (localizationId.indexOf('prizetrophy_2011_') !== -1) return '';

    const start = localizationId.lastIndexOf('_') + 1;

    if (start <= 0) return '';

    const type = localizationId.substring(start);

    if ((type.length > 1) || ((type !== 'g') && (type !== 's') && (type !== 'b'))) return '';

    return type;
};

/** The localization id without its `_<type>`. */
const getBaseNameFromProduct = (localizationId: string): string => {
    const type = getTrophyTypeFromProduct(localizationId);

    if (type.length > 0) return localizationId.slice(0, localizationId.length - 1 - type.length);

    return localizationId;
};

/**
 * The page's offers by model (base name), then by type, both in page order. The first offer of a
 * model and type wins.
 */
const groupTrophyOffers = (offers: IPurchasableOffer[]): Map<string, Map<string, IPurchasableOffer>> => {
    const models = new Map<string, Map<string, IPurchasableOffer>>();

    for (const offer of offers) {
        const baseName = getBaseNameFromProduct(offer.localizationId);
        const type = getTrophyTypeFromProduct(offer.localizationId);

        if (!models.has(baseName)) models.set(baseName, new Map());

        const types = models.get(baseName)!;

        if (!types.has(type)) types.set(type, offer);
    }

    return models;
};

/** The offer of the model in `type`, or that model's first offer. */
const getTrophyOffer = (models: Map<string, Map<string, IPurchasableOffer>>, modelIndex: number, type: string): IPurchasableOffer | undefined => {
    const types = [ ...models.values() ][modelIndex];

    if (!types) return undefined;

    return types.get(type) ?? types.values().next().value;
};

/**
 * The trophy page's model picker (`TrophyCatalogWidget`). The offers are trophy models in three
 * metals: the buttons step through the models (wrapping round) and the colour grid picks the metal,
 * taking the model's first offer when it has none in that metal. The inscription becomes the
 * purchase's extra parameter.
 *
 * With only one offer both buttons hide, and the colour grid too when the offer cannot be coloured.
 * A builders club page has no price box. Until the first preview the bitmap shows the page's second
 * image.
 *
 * Flash loads catalogue images in the background, so one finishing after the first preview would
 * cover it until the next selection. That race is not reproduced.
 */
export const CatalogTrophyWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ modelIndex, setModelIndex ] = useState(0);
    const [ trophyType, setTrophyType ] = useState('g');
    const [ offer, setOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();
    const models = groupTrophyOffers(page.offers);
    const product = offer ? getOfferProduct(offer) : undefined;

    const { texture } = useFurnitureImageTexture(
        product?.furnitureData?.className,
        product?.furnitureData?.colorIndex,
        PREVIEW_DIRECTION,
        RoomGeometryScaleType.ZoomedIn,
        product ? parseInt(product.extraParam) : undefined,
    );

    const selectModel = (index: number, type: string) => {
        const next = getTrophyOffer(models, index, type);

        if (next) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer: next });
    };

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, event => setOffer(event.offer));

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.COLOUR_INDEX, (event) => {
        const type = TROPHY_TYPES[event.index] ?? trophyType;

        setTrophyType(type);
        selectModel(modelIndex, type);
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.TEXT_INPUT, event => page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SET_EXTRA_PARAMETER, parameter: event.text }));

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.WIDGETS_INITIALIZED, () => {
        selectModel(modelIndex, trophyType);

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.COLOUR_ARRAY, colours: TROPHY_COLOURS, backgroundAssetName: 'ctlg_clr_40x32_1', colourAssetName: 'ctlg_clr_40x32_2', chosenColourAssetName: 'ctlg_clr_40x32_3', index: 0 });
    });

    const stepModel = (step: number) => {
        let index = modelIndex + step;

        if (index >= models.size) index = 0;
        if (index < 0) index = models.size - 1;

        setModelIndex(index);
        selectModel(index, trophyType);
    };

    const singleOffer = (page.offers.length === 1);
    const box = (templates && offer)
        ? priceBoxItem(templates, offer, { config, builder: page.isBuilderPage, placement: { reference: 'ctlg_teaserimg_1', dx: 0, top: false, dy: 0 } })
        : undefined;

    // A page of one offer that cannot be coloured (no `*` in its full name) hides the colour grid.
    const single = (page.offers.length === 1) ? getOfferProduct(page.offers[0]) : undefined;
    const colourable = !!single?.furnitureData?.fullName?.includes('*');

    useCatalogWidgetView({
        page: (single && !colourable) ? { colourGridWidget: { visible: false } } : undefined,
        bindings: {
            '': { added: box ? [ box ] : [] },
            // The page's image until there is a furniture picture.
            ctlg_teaserimg_1: offer
                ? {
                        asset: '',
                        children: texture && (
                            <ThemeImage
                                texture={texture}
                                bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                                layout={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
                            />
                        ),
                    }
                : {},
            ctlg_prevmodel_button: { visible: !singleOffer, onPointerTap: () => stepModel(-1) },
            ctlg_nextmodel_button: { visible: !singleOffer, onPointerTap: () => stepModel(1) },
        },
    });

    return null;
};
