import { CatalogPricingModelEnum, CatalogTypeEnum, FurnitureTypeEnum, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useEffect, useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useConfigData } from '#base/context/system';
import { useCatalogWidgetEvent } from '#base/hooks';
import { TemplateBindings, useTemplateLibrary } from '#base/theme';
import { getOfferProduct } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { catalogGridItem, GRID_HILIGHT_BUILDERS_CLUB, GRID_HILIGHT_NORMAL } from './catalogGridItem';

/** The furniture class of each group's offers, in group order. */
const GROUP_CLASS_NAMES: readonly string[] = [ 'wallpaper', 'floor', 'landscape' ];
/** The `groups` selector's buttons, one per group. */
const GROUP_BUTTONS: readonly string[] = [ 'group.walls', 'group.floors', 'group.views' ];
const ROOM_PREVIEW_TILE_SIZE = 64;

/**
 * The page's single and multi offers of wall and floor items, by group, in page order. Any other
 * furniture class is logged and left out, as in Flash.
 */
const createOfferGroups = (offers: IPurchasableOffer[]): IPurchasableOffer[][] => {
    const groups: IPurchasableOffer[][] = GROUP_CLASS_NAMES.map(() => []);

    for (const offer of offers) {
        if ((offer.pricingModel !== CatalogPricingModelEnum.Single) && (offer.pricingModel !== CatalogPricingModelEnum.Multi)) continue;

        const product = getOfferProduct(offer);

        if (!product || !product.furnitureData) continue;
        if ((product.productType !== FurnitureTypeEnum.Wall) && (product.productType !== FurnitureTypeEnum.Floor)) continue;

        const group = GROUP_CLASS_NAMES.indexOf(product.furnitureData.className);

        if (group >= 0) groups[group].push(offer);
    }

    return groups;
};

/**
 * The spaces page's floor, wallpaper and landscape picker (`SpacesNewCatalogWidget`). Each group
 * remembers which offer was picked, and once every group has one the room preview shows all three.
 *
 * Flash also swaps the page's offers for the shown group, which only the page's item grid would
 * read; this page has none, so the page keeps its offers. No grid item carries a bundle counter or
 * guild colours, as the offers are single and multi offers bought for no guild.
 */
export const CatalogSpacesNewWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ groups ] = useState(() => createOfferGroups(page.offers));
    const [ selectedGroup, setSelectedGroup ] = useState(0);
    const [ selectedIndices, setSelectedIndices ] = useState<readonly number[]>([ 0, 0, 0 ]);
    // The walls' first offer is picked from the first render.
    const [ selectedOfferId, setSelectedOfferId ] = useState(() => groups[0][0]?.offerId ?? -1);
    const hilightColor = (page.catalogType === CatalogTypeEnum.Normal) ? GRID_HILIGHT_NORMAL : GRID_HILIGHT_BUILDERS_CLUB;
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();

    /** The three remembered picks, once each group has one. */
    const updateRoomPreview = (indices: readonly number[]) => {
        const wallpaper = groups[0][indices[0]];
        const floor = groups[1][indices[1]];
        const landscape = groups[2][indices[2]];

        if (!floor || !wallpaper || !landscape) return;

        page.events.dispatchEvent({
            type: CatalogWidgetEventEnum.UPDATE_ROOM_PREVIEW,
            floorType: getOfferProduct(floor)?.extraParam ?? '',
            wallType: getOfferProduct(wallpaper)?.extraParam ?? '',
            landscapeType: getOfferProduct(landscape)?.extraParam ?? '',
            tileSize: ROOM_PREVIEW_TILE_SIZE,
        });
    };

    /** Tells the page about a selection and updates the preview with it. Returns the new picks. */
    const dispatchSelection = (group: number, offer: IPurchasableOffer, indices: readonly number[]): readonly number[] => {
        const product = getOfferProduct(offer);

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer });

        if (product && (product.productType === FurnitureTypeEnum.Wall)) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SET_EXTRA_PARAMETER, parameter: product.extraParam });

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SET_EXTRA_PARAMETER, parameter: product?.extraParam ?? '' });

        const next = indices.map((index, at) => ((at === group) ? groups[group].indexOf(offer) : index));

        updateRoomPreview(next);

        return next;
    };

    /** Highlights the item, remembers it as the group's pick, and tells the page. */
    const select = (group: number, offer: IPurchasableOffer, indices: readonly number[]) => {
        setSelectedOfferId(offer.offerId);
        setSelectedIndices(dispatchSelection(group, offer, indices));
    };

    /** Shows a group and selects its remembered offer. */
    const switchCategory = (group: number) => {
        setSelectedGroup(group);

        const offer = groups[group][selectedIndices[group]];

        if (offer) select(group, offer, selectedIndices);
    };

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.WIDGETS_INITIALIZED, () => {
        const offer = groups[selectedGroup][selectedIndices[selectedGroup]];

        if (offer) select(selectedGroup, offer, selectedIndices);
    });

    // The state already starts on the walls' first offer; this tells the page and updates the
    // preview. Must come after the listener above.
    useEffect(() => {
        const offer = groups[0][0];

        updateRoomPreview(offer ? dispatchSelection(0, offer, [ 0, 0, 0 ]) : [ 0, 0, 0 ]);
    }, []);

    const offers = groups[selectedGroup];
    const bindings: TemplateBindings = {};

    GROUP_BUTTONS.forEach((button, group) => {
        bindings[button] = { selected: group === selectedGroup, onPointerTap: () => switchCategory(group) };
    });

    if (templates) {
        bindings.itemGrid = {
            items: offers.map(offer => catalogGridItem(offer, String(offer.offerId), {
                templates,
                config,
                isBuilderPage: page.isBuilderPage,
                isActive: offer.offerId === selectedOfferId,
                hilightColor,
                onPointerDown: () => select(selectedGroup, offer, selectedIndices),
            })),
        };
    }

    useCatalogWidgetView({ bindings });

    return null;
};
