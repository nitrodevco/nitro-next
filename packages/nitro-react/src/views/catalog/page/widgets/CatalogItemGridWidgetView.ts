import { CatalogPricingModelEnum, CatalogTypeEnum, FurnitureTypeEnum, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useEffect, useState } from 'react';

import { requestProductOffer, requestSelectedItemToMover } from '#base/commands';
import { CATALOG_NO_GUILD_SELECTED, CatalogPage, CatalogWidgetEventEnum, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData } from '#base/context/system';
import { useOwnClubLevel } from '#base/context/user';
import { useCatalogWidgetEvent } from '#base/hooks';
import { useLatest, useTemplateLibrary } from '#base/theme';
import { getOfferProduct } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { fitWidgetView, useCatalogWidgetView } from '../catalogWidgetView';
import { catalogGridItem, GRID_HILIGHT_BUILDERS_CLUB, GRID_HILIGHT_NORMAL } from './catalogGridItem';

/** The colour art `select` hands the colour grid (`CatalogWidgetColoursEvent`). */
const COLOUR_BACKGROUND_ASSET = 'ctlg_clr_27x22_1';
const COLOUR_ASSET = 'ctlg_clr_27x22_2';
const COLOUR_CHOSEN_ASSET = 'ctlg_clr_27x22_3';

/** White: skipped as a family's colour, and the `bc_` placeholder preferred. */
const COLOUR_WHITE = 0xFFFFFF;
const COLOUR_BC_WHITE = 0xFFFFFE;

/** The furni's full name has a `*<colour>` part. */
const isColorable = (offer: IPurchasableOffer) => ((getOfferProduct(offer)?.furnitureData?.fullName ?? '').indexOf('*') !== -1);

/** The furni name before `*`: the family a colourable offer groups under. */
const colourFamily = (offer: IPurchasableOffer) => (getOfferProduct(offer)?.furnitureData?.fullName ?? '').split('*')[0];

/** The offers the grid shows, and each colour family's colours by their `*<n>` number. */
interface ItemGridContent {
    gridOffers: IPurchasableOffer[];
    itemColors: Record<string, Record<number, number>>;
}

/**
 * Every offer gets an item, except on a `default_3x3_color_grouping` page. There a colourable family
 * shows one item (its first offer, or for a `bc_` family the offer in white), and the family's
 * colours (each offer's last colour that is not white, by the number after `*`) go to the colour
 * grid when it is selected.
 */
const populateItemGrid = (page: CatalogPage): ItemGridContent => {
    const itemColors: Record<string, Record<number, number>> = {};

    if (page.layoutCode !== 'default_3x3_color_grouping') return { gridOffers: [ ...page.offers ], itemColors };

    const shown: IPurchasableOffer[] = [];
    const familyIndex: Record<string, number> = {};

    for (const offer of page.offers) {
        const furnitureData = getOfferProduct(offer)?.furnitureData;

        if (!furnitureData || !isColorable(offer)) {
            shown.push(offer);

            continue;
        }

        const [ family, number ] = furnitureData.fullName.split('*');
        const colours = (itemColors[family] ??= {});

        let colour = COLOUR_WHITE;

        if (furnitureData.colors) {
            for (const value of furnitureData.colors) {
                if (value !== COLOUR_WHITE) colour = value;
            }

            if (!Object.values(colours).includes(colour)) colours[parseInt(number)] = colour;
        }

        if (familyIndex[family] === undefined) {
            familyIndex[family] = shown.length;
            shown.push(offer);
        } else if ((family.indexOf('bc_') === 0) && ((colour === COLOUR_WHITE) || (colour === COLOUR_BC_WHITE))) {
            shown[familyIndex[family]] = offer;
        }
    }

    return { gridOffers: page.offers.filter(offer => shown.includes(offer)), itemColors };
};

/** The selected offer's family colours in `*<n>` order, none for an offer that is not colourable. */
const getCurrentItemColors = (offer: IPurchasableOffer | undefined, itemColors: Record<string, Record<number, number>>): number[] => {
    if (!offer || !isColorable(offer)) return [];

    const colours = itemColors[colourFamily(offer)] ?? {};

    return Object.keys(colours).map(Number).sort((a, b) => (a - b)).map(key => colours[key]);
};

/** The selected offer's colour index less one. */
const getCurrentItemColourIndex = (offer: IPurchasableOffer | undefined): number => {
    if (!offer || !isColorable(offer)) return 0;

    return Math.max((getOfferProduct(offer)?.furnitureData?.colorIndex ?? 0) - 1, 0);
};

/**
 * The page's offer grid (`ItemGridCatalogWidget`). The page reaches `select` too
 * (`CatalogPage.selectOffer`). A search hit is a lazy item: selecting it asks the server for its
 * offer, which `HabboCatalog.onProductOffer` answers.
 *
 * A pick in the colour grid moves the selected item to the offer of that colour without telling the
 * colour grid again, and a picked group rebuilds the icons in its colours. A press that leaves an
 * item drags its offer into the room.
 */
export const CatalogItemGridWidgetView = ({ page, tags }: CatalogWidgetProps) => {
    const [ content, setContent ] = useState<ItemGridContent>(() => populateItemGrid(page));
    const [ selectedOffer, setSelectedOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const [ guildStuffData, setGuildStuffData ] = useState<readonly string[] | undefined>(undefined);
    const clubLevel = useOwnClubLevel();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();
    // The pressed item, kept from the press until it is released or left.
    const [ pressed, setPressed ] = useState<IPurchasableOffer | undefined>(undefined);

    /**
     * An offer the user's club level allows goes to the object mover with the grid as its receiver,
     * and a drop in the room starts its purchase.
     */
    const startDragAndDrop = (offer: IPurchasableOffer) => {
        if (Number(clubLevel) < offer.clubLevel) return;

        requestSelectedItemToMover(store, {
            onDragAndDropDone: (placed, userName) => {
                if (placed) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.INIT_PURCHASE, enableBuyAsGift: false, userName });
            },
        }, offer);
    };

    const select = (offer: IPurchasableOffer, notifyColours: boolean) => {
        setSelectedOffer(offer);

        const product = getOfferProduct(offer);

        if (offer.isLazy) {
            if (product?.furnitureData) requestProductOffer(send, product.furnitureData.rentOfferId > -1 ? product.furnitureData.rentOfferId : product.furnitureData.purchaseOfferId);

            return;
        }

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer });

        if (product && (product.productType === FurnitureTypeEnum.Wall)) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SET_EXTRA_PARAMETER, parameter: product.extraParam });

        if (notifyColours) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.COLOUR_ARRAY, colours: getCurrentItemColors(offer, content.itemColors), backgroundAssetName: COLOUR_BACKGROUND_ASSET, colourAssetName: COLOUR_ASSET, chosenColourAssetName: COLOUR_CHOSEN_ASSET, index: getCurrentItemColourIndex(offer) });
    };

    const selectRef = useLatest(select);

    useEffect(() => page.registerItemGrid({ select: (offer, notifyColours) => selectRef.current(offer, notifyColours) }), [ page ]);

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.GUILD_SELECTED, (event) => {
        setGuildStuffData((event.guildId === CATALOG_NO_GUILD_SELECTED) ? undefined : [ '0', event.guildId.toString(), event.badgeCode, event.color1, event.color2 ]);
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.COLOUR_INDEX, (event) => {
        if (!selectedOffer || !content.gridOffers.includes(selectedOffer) || !isColorable(selectedOffer)) return;

        const fullName = `${colourFamily(selectedOffer)}*${event.index + 1}`;
        // Flash moves the item to every offer of that name in turn, selecting each; the last one stays.
        const matches = page.offers.filter(offer => (getOfferProduct(offer)?.furnitureData?.fullName === fullName));

        if (!matches.length) return;

        setContent({ ...content, gridOffers: content.gridOffers.map(offer => ((offer === selectedOffer) ? matches[matches.length - 1] : offer)) });

        for (const match of matches) select(match, false);
    });

    const bundleCounters = new Map<IPurchasableOffer, number>();

    for (const offer of page.offers) {
        if (Number(offer.pricingModel) === Number(CatalogPricingModelEnum.Bundle)) bundleCounters.set(offer, bundleCounters.size + 1);
    }

    const hilightColor = (page.catalogType === CatalogTypeEnum.Normal) ? GRID_HILIGHT_NORMAL : GRID_HILIGHT_BUILDERS_CLUB;

    useCatalogWidgetView(templates && {
        template: 'itemGridWidget',
        bindings: {
            itemGrid: {
                // The rows touch; the columns keep the layout's spacing.
                verticalSpacing: 0,
                items: content.gridOffers.map(offer => catalogGridItem(offer, String(offer.offerId), {
                    templates,
                    config,
                    isBuilderPage: page.isBuilderPage,
                    isActive: offer === selectedOffer,
                    hilightColor,
                    bundleCounter: bundleCounters.get(offer),
                    guildStuffData,
                    onPointerDown: () => {
                        setPressed(offer);
                        select(offer, true);
                    },
                    onPointerUp: () => setPressed(undefined),
                    onPointerOut: () => {
                        if (pressed !== offer) return;

                        setPressed(undefined);
                        startDragAndDrop(offer);
                    },
                })),
            },
        },
        arrange: tags.includes('FIXED') ? undefined : fitWidgetView,
    });

    return null;
};
