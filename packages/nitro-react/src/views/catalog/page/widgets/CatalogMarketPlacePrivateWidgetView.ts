import { LayoutWindow, TemplateBindings, TemplateElement, TemplateItem, TemplateWindows } from '@nitrodevco/nitro-theme';
import { useEffect, useState } from 'react';

import { buyPrivateMarketplaceOffer, canRecallAllPrivateMarketplaceOffers, closePrivateMarketplaceOffers, isPrivateMarketplaceRequestPending, openPrivateMarketplaceOffers, recallAllPrivateMarketplaceOffers, requestPrivateMarketplaceOffers, searchPrivateMarketplaceOffers, sortPrivateMarketplaceOffers, takeBackPrivateMarketplaceOffer } from '#base/commands';
import { useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useSystemStore, useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { findTemplateChild, useTemplateLibrary } from '#base/theme';
import { getPrivateMarketplacePage } from '#base/utils';
import { marketplaceOfferImageBindings } from '#base/views/catalog/marketplace/marketplaceOfferImage';
import { marketplaceOfferUsageStateBinding } from '#base/views/catalog/marketplace/marketplaceOfferRow';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY, catalogTemplateId } from '../catalogTemplates';
import { fitWidgetView, useCatalogWidgetView } from '../catalogWidgetView';
import { createPrivateMarketplaceTexts, getPrivateMarketplaceButton, getPrivateMarketplaceRows, getPrivateMarketplaceStatusText, PrivateMarketplaceRow } from './privateMarketplaceRows';

/** The texts `render` cuts before the row's button: their `autoSize` is `none` and their overflow `...`. */
const ROW_TEXTS = [ 'item_name', 'item_desc', 'item_price', 'item_usage_state', 'offer_count' ];

/** `render`'s `item_desc.y` and `item_usage_state.y`: the description shown under the name, the usage state under the price. */
const ROW_DESCRIPTION_Y = 19;
const ROW_USAGE_STATE_Y = 42;

/** `render`'s `offer_count.y + 12`: the usage state under an open offer's time left. */
const ROW_USAGE_STATE_UNDER_TIME_LEFT = 12;

/** `render`'s `buy_button.width = 75`, set before its caption, which the button grows to fit (`expand_to_accommodate`). */
const ROW_BUTTON_WIDTH = 75;

/** `unk_34fdd32`'s 6 pixels between the header's controls, and between the status and the control beside it. */
const HEADER_GAP = 6;

/** `unk_34fdd32`'s `status.height`: two wrapped lines for the load failure, one otherwise. */
const STATUS_FAILED_HEIGHT = 50;
const STATUS_HEIGHT = 20;

/** Built once per row template: the template engine reuses a clone's nodes only while its prototype is the same object. */
const rowPrototypes = new WeakMap<TemplateElement, TemplateElement>();

/** The row prototype with `render`'s `autoSize = "none"` on its texts. */
const getRowPrototype = (row: TemplateElement): TemplateElement => {
    let prototype = rowPrototypes.get(row);

    if (!prototype) {
        prototype = { ...row, children: row.children.map(child => ((child.name !== undefined) && ROW_TEXTS.includes(child.name)) ? { ...child, vars: { ...child.vars, auto_size: 'none' } } : child) };
        rowPrototypes.set(row, prototype);
    }

    return prototype;
};

/** `offers.visibleRegion`: the scrollable list's `_ITEMLIST`, narrowed while its scrollbar shows. */
const innerList = (list: LayoutWindow | undefined): LayoutWindow | undefined => {
    if (!list || !('list' in list)) return undefined;

    return list.list as LayoutWindow | undefined;
};

/**
 * The rows' width, as `render` takes it: the row template's, or the list's visible part when that is
 * narrower. The window's setup works it out and its rows' setups, which run after it, read it.
 */
interface RowLayout {
    width: number;
}

/**
 * `render`'s two passes over a row, done as the row is set up - before its list takes it, where Flash
 * makes the second once all are in. The first: the description under the name, the usage state under
 * the price - under an open offer's time left in build 128 - and a usable offer's row grown to hold it.
 * The second: the row at the rows' width; `buy_button` at least 75 wide, against the row's right edge,
 * in by the image's inset, and centred down it; the texts as wide as the room before the button leaves
 * them.
 */
const arrangeRow = (layout: RowLayout, row: PrivateMarketplaceRow) => ({ find, root }: TemplateWindows) => {
    const item = root();

    if (!item) return;

    find('item_desc')?.setY(ROW_DESCRIPTION_Y);

    const usageState = find('item_usage_state');
    const timeLeft = find('offer_count');

    if (usageState) {
        usageState.setY(((row.timeLeft !== undefined) && timeLeft) ? (timeLeft.y + ROW_USAGE_STATE_UNDER_TIME_LEFT) : ROW_USAGE_STATE_Y);

        if (row.offer.isUsable) item.setHeight(Math.max(item.height, usageState.y + usageState.height + 1));
    }

    item.setWidth(layout.width);

    const button = find('buy_button');

    if (!button) return;

    const inset = find('image_container')?.x ?? 0;

    button.setWidth(Math.max(ROW_BUTTON_WIDTH, button.width));
    button.setX(item.width - button.width - inset);
    button.setY(Math.floor((item.height - button.height) / 2));

    for (const name of ROW_TEXTS) {
        const text = find(name);

        text?.setWidth(Math.max(0, button.x - text.x - inset));
    }
};

/**
 * `render`: one clone of the row template for a listed offer (`getPrivateMarketplaceRows`) - its name,
 * who it is to or from, its price in credits, an open offer's time left in `offer_count`, a usable
 * offer's usage state, the icon and its overlays, without `view more` - and its button
 * (`getPrivateMarketplaceButton`).
 */
const offerRow = (from: TemplateElement, layout: RowLayout, row: PrivateMarketplaceRow, button: ReturnType<typeof getPrivateMarketplaceButton>, t: (key: string) => string, onBuy: () => void, onTakeBack: () => void): TemplateItem => {
    let onPointerTap: (() => void) | undefined = undefined;

    if (button.action === 'buy') onPointerTap = onBuy;
    if (button.action === 'take_back') onPointerTap = onTakeBack;

    const bindings: TemplateBindings = {
        item_name: { caption: row.name, crop: true },
        item_desc: { visible: true, caption: row.description, crop: true },
        item_price: { caption: row.price, crop: true },
        item_usage_state: { ...marketplaceOfferUsageStateBinding(row.data, t), crop: true },
        offer_count: (row.timeLeft !== undefined) ? { visible: true, caption: row.timeLeft, crop: true } : { visible: false },
        more_button: { visible: false },
        ...marketplaceOfferImageBindings(row.data, true),
        buy_button: { caption: button.caption, disabled: button.disabled, onPointerTap },
    };

    return { key: String(row.offer.offerId), from, bindings, arrange: arrangeRow(layout, row) };
};

/**
 * `marketPlacePrivateWidget` - build 116's `UnknownCatalogWidget_38c375`, the one widget of the
 * `marketplace_private` page `loadCatalogPage` shows for a private marketplace page. Its `init`
 * opens the private offer list (`UnknownClass_7924a9.open`) in its container for the page's
 * direction - `received` for "Private for me", `sent` for "My private offers" - and fails, the
 * container removed, for a page that is neither or when the `private_marketplace_offers` window or
 * the row template is missing. Its `dispose` closes the list. What the list does is
 * `catalogMarketplaceCommands`', as build 128 has it.
 *
 * - The window is `private_marketplace_offers`, sized to the container. Build 128's header:
 *   `search_input` (`unk_deb31b`) searches with `search_button` (`generic.search`) or Enter, and its
 *   text emptied while a search is on searches again for nothing; `clear_search` shows while it holds
 *   text and empties it; `refresh` (`generic.refresh`) asks for the list again; the received list has
 *   `price_sort` ("Sort by:", "Most expensive", "Least expensive") and the sent list
 *   `recall_all_button` (`shop.marketplace.recall.all.button`), neither once the list failed to load.
 * - `status` always shows (`statusText`): failed, loading, how many rows the search left, or none;
 *   `offers` lists the rows while there are any.
 * - The rows are `marketplace_offer_row`, the ubuntu viewer's (the port's catalogue is the ubuntu
 *   one), filled as `offerRow` says. `unk_34fdd32` lays the header out from where the rows end: the
 *   refresh, search button and the search field's border to its left; the sort or recall button there;
 *   the status as wide as the room beside it, taller for the load failure. Build 128 also wraps that
 *   failure's text, which the template's text cannot be told to do: it draws on one line.
 * - Buy opens the purchase confirmation for a received open offer (`buyPrivateMarketplaceOffer`);
 *   take back and recall all confirm first (`takeBackPrivateMarketplaceOffer`,
 *   `recallAllPrivateMarketplaceOffers`). A button whose request is waiting for its answer is
 *   disabled, the sent rows' too while the recall is; the recall button is enabled only as
 *   `canRecallAllPrivateMarketplaceOffers` says.
 */
export const CatalogMarketPlacePrivateWidgetView = ({ page }: CatalogWidgetProps) => {
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const wallItems = useSystemStore(x => x.wallItems);
    const friends = useUserStore(x => x.friends);
    const open = useCatalogStore(x => x.marketplacePrivateOpen);
    const storedOffers = useCatalogStore(x => x.marketplacePrivateOffers);
    const storedLoadFailed = useCatalogStore(x => x.marketplacePrivateLoadFailed);
    const pending = useCatalogStore(x => x.marketplacePrivatePending);
    const query = useCatalogStore(x => x.marketplacePrivateQuery);
    const sortSelection = useCatalogStore(x => x.marketplacePrivateSort);
    // `search_input`'s text: only a search makes it the list's `_query`. The window, and so the field, is built anew for each page.
    const [ searchText, setSearchText ] = useState('');
    // `m3(page.pageId)`: while the list is up, its `_direction` is always the page's.
    const direction = getPrivateMarketplacePage(page.pageId)?.direction;
    const windowTemplate = templates?.[catalogTemplateId('private_marketplace_offers')];
    const rowTemplate = templates?.[catalogTemplateId('marketplace_offer_row')];
    const rowElement = rowTemplate ? findTemplateChild(rowTemplate.elements, 'offer_item') : undefined;
    const ready = !!(windowTemplate && rowElement && direction);

    // `init` -> `open`, `dispose` -> `close`.
    useEffect(() => {
        if (!ready || !direction) return;

        openPrivateMarketplaceOffers(send, store, direction);

        return () => closePrivateMarketplaceOffers(store);
    }, [ ready, direction, send, store ]);

    const texts = createPrivateMarketplaceTexts(t);
    // Until `open` has run, the window shows what it shows right after: a list being asked for.
    const offers = open ? storedOffers : undefined;
    const loadFailed = open && storedLoadFailed;
    const sent = (direction === 'sent');
    const recallAllPending = isPrivateMarketplaceRequestPending(pending, 'all');
    const canRecallAll = !!direction && canRecallAllPrivateMarketplaceOffers(direction, offers, pending);
    const items: TemplateItem[] = [];
    const rowLayout: RowLayout = { width: rowElement?.width ?? 0 };

    if (rowElement && direction) {
        const from = getRowPrototype(rowElement);

        for (const row of getPrivateMarketplaceRows(offers ?? [], direction, query, sortSelection, friends, wallItems, texts)) {
            const button = getPrivateMarketplaceButton(row.offer, direction, isPrivateMarketplaceRequestPending(pending, row.offer.offerId) || (sent && recallAllPending), texts);

            items.push(offerRow(from, rowLayout, row, button, t, () => buyPrivateMarketplaceOffer(store, row.data), () => takeBackPrivateMarketplaceOffer(send, store, row.offer.offerId)));
        }
    }

    // `refresh`: the list of the window's direction asked for again.
    const refreshList = () => {
        if (direction) requestPrivateMarketplaceOffers(send, store, direction);
    };

    // `unk_deb31b`'s `WE_CHANGE`: `clear_search` follows the text, and emptying it ends a search that is on.
    const changeSearchText = (text: string) => {
        setSearchText(text);

        if (!text.length && (query !== '')) searchPrivateMarketplaceOffers(store, text);
    };

    // `clear_search`'s click: the field emptied, and searched.
    const clearSearch = () => {
        setSearchText('');
        searchPrivateMarketplaceOffers(store, '');
    };

    /**
     * `open`'s `width` / `height` to the container, then `render`'s rows' width and `unk_34fdd32` from
     * where the rows end. The list's visible part is read before the rows go in, so without a scrollbar
     * they may bring - which the bundled one's 17 pixels leave at the template's 340 all the same.
     */
    const arrange = (windows: TemplateWindows) => {
        fitWidgetView(windows);

        const list = windows.find('offers');
        const visible = innerList(list) ?? list;

        if (!list || !visible || !rowElement) return;

        rowLayout.width = Math.min(rowElement.width, visible.width);

        const right = list.x + rowLayout.width;
        const refresh = windows.find('refresh');
        const searchButton = windows.find('search_button');
        const searchBorder = windows.find('search_border');

        if (refresh && searchButton && searchBorder) {
            refresh.setX(right - refresh.width);
            searchButton.setX(refresh.x - searchButton.width - HEADER_GAP);
            searchBorder.setWidth(searchButton.x - HEADER_GAP);
        }

        const recallAll = windows.find('recall_all_button');
        const priceSort = windows.find('price_sort');

        recallAll?.setX(right - recallAll.width);
        priceSort?.setX(right - priceSort.width);

        const status = windows.find('status');

        if (!status) return;

        const control = sent ? recallAll : priceSort;

        status.setWidth(((control && !loadFailed) ? (control.x - HEADER_GAP) : right) - status.x);
        status.setHeight(loadFailed ? STATUS_FAILED_HEIGHT : STATUS_HEIGHT);
    };

    useCatalogWidgetView(templates && (ready
        ? {
                template: 'private_marketplace_offers',
                bindings: {
                    search_input: {
                        caption: searchText,
                        onChange: changeSearchText,
                        onKeyDown: (key) => {
                            if (key === 'Enter') searchPrivateMarketplaceOffers(store, searchText);
                        },
                    },
                    search_button: { caption: texts.text('generic.search', 'Search'), onPointerTap: () => searchPrivateMarketplaceOffers(store, searchText) },
                    clear_search: { visible: searchText.length > 0, onPointerTap: clearSearch },
                    refresh: { caption: texts.text('generic.refresh', 'Refresh'), onPointerTap: refreshList },
                    price_sort: {
                        visible: !sent && !loadFailed,
                        options: [ texts.text('shop.marketplace.sort.label', 'Sort by:'), texts.text('shop.marketplace.highest.price', 'Most expensive'), texts.text('shop.marketplace.lowest.price', 'Least expensive') ],
                        selection: sortSelection,
                        onSelect: selection => sortPrivateMarketplaceOffers(store, selection),
                    },
                    recall_all_button: {
                        visible: sent && !loadFailed,
                        caption: texts.text('shop.marketplace.recall.all.button', 'Recall all'),
                        disabled: !canRecallAll,
                        onPointerTap: () => recallAllPrivateMarketplaceOffers(send, store),
                    },
                    status: { caption: getPrivateMarketplaceStatusText(loadFailed, offers, items.length, texts) },
                    offers: { visible: items.length > 0, items },
                },
                arrange,
            }
        : { bindings: {}, removed: true }));

    return null;
};
