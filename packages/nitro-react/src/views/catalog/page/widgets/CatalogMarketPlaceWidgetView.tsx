import { TemplateBindings, TemplateElement, TemplateItem, TemplateWindows } from '@nitrodevco/nitro-theme';
import { useEffect, useState } from 'react';

import { buyMarketplaceOffer, requestMarketplaceItemStats, requestMarketplaceOffers } from '#base/commands';
import { useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useSystemStore, useTranslation } from '#base/context/system';
import { useAccountSafetyLocked } from '#base/context/user';
import { findTemplateChild, useTemplateLibrary } from '#base/theme';
import { getMarketplaceOfferTexts, getMarketplacePublicPriceText, MARKETPLACE_OFFER_SOURCE_ALL, MARKETPLACE_OFFER_SOURCE_OPTIONS, MarketplaceOfferData, resolveMarketplaceOfferSource } from '#base/utils';
import { CatalogMarketplaceOfferDetailsView } from '#base/views/catalog/marketplace/CatalogMarketplaceOfferDetailsView';
import { marketplaceOfferImageBindings } from '#base/views/catalog/marketplace/marketplaceOfferImage';
import { marketplaceOfferUsageStateBinding } from '#base/views/catalog/marketplace/marketplaceOfferRow';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY, catalogTemplateId } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';

/** The inputs are cut at these lengths on every change. */
const MAX_SEARCH_STRING_LENGTH = 40;
const MAX_PRICE_STRING_LENGTH = 10;

/** `search_selector`'s three buttons and the sort types each one has. */
type SearchCategory = 'search_by_activity' | 'search_by_value' | 'search_advanced';

const SEARCH_CATEGORIES: readonly SearchCategory[] = [ 'search_by_activity', 'search_by_value', 'search_advanced' ];

const SORT_TYPES: Record<SearchCategory, readonly number[]> = {
    search_by_value: [ 1, 2 ],
    search_by_activity: [ 3, 4, 5, 6 ],
    search_advanced: [ 1, 2, 3, 4, 5, 6 ],
};

/** The fields a search reads off the search container, and the offer source, which outlives it. */
interface SearchFields {
    category: SearchCategory;
    sortSelection: number;
    combineUniques: boolean;
    searchInput: string;
    minPriceInput: string;
    maxPriceInput: string;
    offerSource: number;
}

type Translate = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

const offerItem = (from: string | TemplateElement, offer: MarketplaceOfferData, safetyLocked: boolean, t: Translate, wallItems: Parameters<typeof getMarketplaceOfferTexts>[1], onBuy: () => void, onMore: () => void): TemplateItem => {
    const { name, description } = getMarketplaceOfferTexts(offer, wallItems, t);

    return {
        key: String(offer.offerId),
        from,
        bindings: {
            item_name: { caption: name },
            item_desc: { caption: description },
            item_price: { caption: getMarketplacePublicPriceText(offer, t) },
            offer_count: { caption: t('catalog.marketplace.offer_count', '', { count: String(offer.offerCount) }) },
            item_usage_state: marketplaceOfferUsageStateBinding(offer, t),
            ...marketplaceOfferImageBindings(offer, true),
            buy_button: { disabled: safetyLocked, onPointerTap: onBuy },
            more_button: { onPointerTap: onMore },
        },
    };
};

/**
 * The marketplace's public offers (`marketPlaceWidget`, `MarketPlaceCatalogWidget`).
 * - Picking a search category builds its search anew: the inputs start empty, the first sort type is
 *   selected and the combine checkbox keeps its state. The two simple categories search at once; the
 *   advanced one waits for its search button.
 * - `offer_source_dropmenu` lists its choices in English, not texts, and every category keeps the
 *   choice. The client filters nothing itself: the server answers what the source means.
 * - A search sends an empty price as -1 and no selected sort type as 1. The search button does
 *   nothing while the text is the `catalog.marketplace.search_name` label.
 * - A list arriving closes the details view and fills the list. Flash adds the rows five at a time
 *   on a timer; here they are all there at once.
 */
export const CatalogMarketPlaceWidgetView = ({ tags }: CatalogWidgetProps) => {
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const wallItems = useSystemStore(x => x.wallItems);
    const offers = useCatalogStore(x => x.marketplaceOffers);
    const totalItemsFound = useCatalogStore(x => x.marketplaceTotalItemsFound);
    const offersSerial = useCatalogStore(x => x.marketplaceOffersSerial);
    const safetyLocked = useAccountSafetyLocked();
    const [ fields, setFields ] = useState<SearchFields>({ category: 'search_by_activity', sortSelection: 0, combineUniques: true, searchInput: '', minPriceInput: '', maxPriceInput: '', offerSource: MARKETPLACE_OFFER_SOURCE_ALL });
    // Bumped by each category pick, which builds the search window anew.
    const [ searchBuild, setSearchBuild ] = useState(0);
    // The list serial the last search was sent at: "searching" until a newer list arrives.
    const [ searchSerial, setSearchSerial ] = useState(offersSerial);
    // The list the widget was built on: its rows only fill once a list arrives after that (`init` removes the template).
    const [ mountSerial ] = useState(offersSerial);
    const [ detailsOffer, setDetailsOffer ] = useState<MarketplaceOfferData | undefined>(undefined);
    const [ detailsSerial, setDetailsSerial ] = useState(offersSerial);

    if (detailsSerial !== offersSerial) {
        setDetailsSerial(offersSerial);
        setDetailsOffer(undefined);
    }

    const doSearch = (next: SearchFields) => {
        const sortTypes = SORT_TYPES[next.category];
        const sortType = ((next.sortSelection >= 0) && (next.sortSelection < sortTypes.length)) ? sortTypes[next.sortSelection] : 1;
        const isAdvanced = (next.category === 'search_advanced');
        const minPrice = (!isAdvanced || (next.minPriceInput === '')) ? -1 : parseInt(next.minPriceInput, 10);
        const maxPrice = (!isAdvanced || (next.maxPriceInput === '')) ? -1 : parseInt(next.maxPriceInput, 10);

        setSearchSerial(requestMarketplaceOffers(send, store, minPrice, maxPrice, isAdvanced ? next.searchInput : '', sortType, next.combineUniques, next.offerSource));
    };

    // Runs the activity search once.
    useEffect(() => {
        requestMarketplaceOffers(send, store, -1, -1, '', SORT_TYPES.search_by_activity[0], true);
    }, [ send, store ]);

    const selectSearchCategory = (category: SearchCategory) => {
        const next: SearchFields = { ...fields, category, sortSelection: 0, searchInput: '', minPriceInput: '', maxPriceInput: '' };

        setFields(next);
        setSearchBuild(searchBuild + 1);

        if (category !== 'search_advanced') doSearch(next);
    };

    const selectSort = (sortSelection: number) => {
        const next = { ...fields, sortSelection };

        setFields(next);

        if (next.category !== 'search_advanced') doSearch(next);
    };

    const selectOfferSource = (selection: number) => {
        const next = { ...fields, offerSource: resolveMarketplaceOfferSource(selection) };

        setFields(next);

        if (next.category !== 'search_advanced') doSearch(next);
    };

    const toggleCombineUniques = () => {
        const next = { ...fields, combineUniques: !fields.combineUniques };

        setFields(next);
        doSearch(next);
    };

    const searchButton = () => {
        if (fields.searchInput === t('catalog.marketplace.search_name')) return;

        doSearch(fields);
    };

    const showDetails = (offer: MarketplaceOfferData) => {
        setDetailsOffer(offer);
        requestMarketplaceItemStats(send, store, offer);
    };

    let statusText: string;

    if ((searchSerial === offersSerial) || (mountSerial === offersSerial) || !offers) {
        statusText = t('catalog.marketplace.searching');
    } else if (totalItemsFound > 0) {
        statusText = t('catalog.marketplace.items_found', '', { count: String(totalItemsFound) });

        if ((offers.length > 0) && (offers.length < totalItemsFound)) statusText += `. ${t('catalog.marketplace.items_shown', '', { count: String(offers.length) })}.`;
    } else {
        statusText = t('catalog.marketplace.no_items');
    }

    const isAdvanced = (fields.category === 'search_advanced');
    const searchTemplate = templates?.[catalogTemplateId(isAdvanced ? 'marketplace_search_advanced' : 'marketplace_search_simple')];
    // The `offer_item` prototype: from the row layout (`marketplace_offer_row` in an embedded
    // container, `marketplace_offer_row_legacy` otherwise), else the first item of `offer_list`, the
    // layout's own in an embedded container and the attached view's otherwise.
    const embedded = tags.includes('EMBEDDED');
    const offerRowTemplate = templates?.[catalogTemplateId(embedded ? 'marketplace_offer_row' : 'marketplace_offer_row_legacy')];
    const offerItemFrom = offerRowTemplate
        ? findTemplateChild(offerRowTemplate.elements, 'offer_item')
        : (embedded ? 'offer_item' : (templates && findTemplateChild(templates[catalogTemplateId('marketPlaceWidget')]?.elements ?? [], 'offer_item')));

    // The search window a category pick builds, as its fields are.
    const searchBindings: TemplateBindings = {
        sort_dropmenu: { options: SORT_TYPES[fields.category].map(type => `\${catalog.marketplace.sort.${type}}`), selection: fields.sortSelection, onSelect: selectSort },
        offer_source_dropmenu: { options: MARKETPLACE_OFFER_SOURCE_OPTIONS, selection: fields.offerSource, onSelect: selectOfferSource },
        combine_uniques_checkbox: { selected: fields.combineUniques, onPointerTap: toggleCombineUniques },
    };

    if (isAdvanced) {
        searchBindings.search_input = { caption: fields.searchInput, onChange: value => setFields({ ...fields, searchInput: value.slice(0, MAX_SEARCH_STRING_LENGTH) }) };
        searchBindings.min_price_input = { caption: fields.minPriceInput, restrict: '0-9', onChange: value => setFields({ ...fields, minPriceInput: value.slice(0, MAX_PRICE_STRING_LENGTH) }) };
        searchBindings.max_price_input = { caption: fields.maxPriceInput, restrict: '0-9', onChange: value => setFields({ ...fields, maxPriceInput: value.slice(0, MAX_PRICE_STRING_LENGTH) }) };
        searchBindings.search_button = { onPointerTap: searchButton };
    }

    const mainVisible = !detailsOffer;
    const bindings: TemplateBindings = {
        // The main view's parts, hidden under the details.
        search_selector: { visible: mainVisible },
        search_container: {
            visible: mainVisible,
            items: searchTemplate ? [ { key: `${fields.category}:${searchBuild}`, from: searchTemplate, bindings: searchBindings } ] : [],
        },
        status_text: { visible: mainVisible, caption: statusText },
        offer_list: {
            visible: mainVisible,
            items: (offerItemFrom && (mountSerial !== offersSerial) && offers)
                ? offers.map(offer => offerItem(offerItemFrom, offer, safetyLocked, t, wallItems, () => buyMarketplaceOffer(store, offer.offerId), () => showDetails(offer)))
                : [],
        },
        '': {
            children: detailsOffer && (
                <CatalogMarketplaceOfferDetailsView
                    key={detailsOffer.offerId}
                    offer={detailsOffer}
                    safetyLocked={safetyLocked}
                    onBack={() => setDetailsOffer(undefined)}
                    onBuy={() => buyMarketplaceOffer(store, detailsOffer.offerId)}
                />
            ),
        },
    };

    for (const category of SEARCH_CATEGORIES) bindings[category] = { selected: fields.category === category, onPointerTap: () => selectSearchCategory(category) };

    /**
     * The search container grows to the search built into it: the advanced one with the
     * `offer_source_container` row is 150 tall, and a 120-tall one fits as it is. The status text
     * and offer list move down by as much, and the list is shortened by it.
     */
    const arrange = ({ find }: TemplateWindows) => {
        const container = find('search_container');
        const grow = (container && searchTemplate) ? (searchTemplate.height - container.height) : 0;

        if (!container || (grow <= 0)) return;

        container.setHeight(container.height + grow);
        find('status_text')?.offset(0, grow);

        const list = find('offer_list');

        list?.setRectangle(list.x, list.y + grow, list.width, list.height - grow);
    };

    useCatalogWidgetView(templates && { template: 'marketPlaceWidget', bindings, arrange });

    return null;
};
