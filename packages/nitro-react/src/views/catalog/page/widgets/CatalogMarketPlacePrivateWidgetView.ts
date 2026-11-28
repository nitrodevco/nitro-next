import { IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';
import { LayoutWindow, TemplateBindings, TemplateElement, TemplateItem, TemplateWindows } from '@nitrodevco/nitro-theme';
import { useEffect } from 'react';

import { buyPrivateMarketplaceOffer, closePrivateMarketplaceOffers, openPrivateMarketplaceOffers, requestPrivateMarketplaceOffers, takeBackPrivateMarketplaceOffer } from '#base/commands';
import { useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useSystemStore, useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { findTemplateChild, useTemplateLibrary } from '#base/theme';
import { createPrivateMarketplaceOfferData, getPrivateMarketplacePage, getPrivateMarketplaceRowButton, getPrivateMarketplaceRowTexts, getPrivateMarketplaceStatus, PrivateMarketplaceDirection } from '#base/utils';
import { marketplaceOfferImageBindings } from '#base/views/catalog/marketplace/marketplaceOfferImage';
import { marketplaceOfferUsageStateBinding } from '#base/views/catalog/marketplace/marketplaceOfferRow';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY, catalogTemplateId } from '../catalogTemplates';
import { fitWidgetView, useCatalogWidgetView } from '../catalogWidgetView';

/** The texts `render` cuts before the row's button: their `autoSize` is `none` and their overflow `...`. */
const ROW_TEXTS = [ 'item_name', 'item_desc', 'item_price', 'item_usage_state' ];

/** `render`'s `item_desc.y` and `item_usage_state.y`: the description shown under the name, the usage state under the price. */
const ROW_DESCRIPTION_Y = 19;
const ROW_USAGE_STATE_Y = 42;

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
 * `render`'s second pass over a row, done as the row is set up - before its list takes it, where
 * Flash goes over the rows once all are in: the row at the rows' width; `buy_button` against its
 * right edge, in by the image's inset, and centred down it; the description under the name and
 * the usage state under the price; the texts as wide as the room before the button leaves them.
 */
const arrangeRow = (layout: RowLayout) => ({ find, root }: TemplateWindows) => {
    const row = root();

    if (!row) return;

    row.setWidth(layout.width);
    find('item_desc')?.setY(ROW_DESCRIPTION_Y);
    find('item_usage_state')?.setY(ROW_USAGE_STATE_Y);

    const button = find('buy_button');

    if (!button) return;

    const inset = find('image_container')?.x ?? 0;

    button.setX(row.width - button.width - inset);
    button.setY(Math.floor((row.height - button.height) / 2));

    for (const name of ROW_TEXTS) {
        const text = find(name);

        text?.setWidth(Math.max(0, button.x - text.x - inset));
    }
};

type Translate = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

/**
 * `render`: one clone of the row template for an offer - its name, who it is to or from, its price
 * in credits, a usable offer's usage state, the icon and its overlays, without the offer count or
 * `view more` - and its button (`getPrivateMarketplaceRowButton`).
 */
const offerRow = (from: TemplateElement, layout: RowLayout, offer: IPrivateMarketplaceOffer, direction: PrivateMarketplaceDirection, pending: readonly number[], friends: Parameters<typeof getPrivateMarketplaceRowTexts>[2], wallItems: Parameters<typeof getPrivateMarketplaceRowTexts>[3], t: Translate, onBuy: () => void, onTakeBack: () => void): TemplateItem => {
    const data = createPrivateMarketplaceOfferData(offer);
    const texts = getPrivateMarketplaceRowTexts(offer, direction, friends, wallItems, t);
    const button = getPrivateMarketplaceRowButton(offer, direction, pending, t);
    let onPointerTap: (() => void) | undefined = undefined;

    if (button.action === 'buy') onPointerTap = onBuy;
    if (button.action === 'take_back') onPointerTap = onTakeBack;

    const bindings: TemplateBindings = {
        item_name: { caption: texts.name, crop: true },
        item_desc: { visible: true, caption: texts.description, crop: true },
        item_price: { caption: texts.price, crop: true },
        item_usage_state: { ...marketplaceOfferUsageStateBinding(data, t), crop: true },
        offer_count: { visible: false },
        more_button: { visible: false },
        ...marketplaceOfferImageBindings(data, true),
        buy_button: { caption: button.caption, disabled: button.disabled, onPointerTap },
    };

    return { key: String(offer.offerId), from, bindings, arrange: arrangeRow(layout) };
};

/**
 * `marketPlacePrivateWidget` - build 116's `UnknownCatalogWidget_38c375`, the one widget of the
 * `marketplace_private` page `loadCatalogPage` shows for a private marketplace page. Its `init`
 * opens the private offer list (`UnknownClass_7924a9.open`) in its container for the page's
 * direction - `received` for "Private for me", `sent` for "My private offers" - and fails, the
 * container removed, for a page that is neither or when the `private_marketplace_offers` window or
 * the row template is missing. Its `dispose` closes the list. What the list does is
 * `catalogMarketplaceCommands`'.
 *
 * - The window is `private_marketplace_offers`, sized to the container: `refresh` (`generic.refresh`)
 *   asks for the list again, `status` says it is loading, failed or empty while no offer shows
 *   (`getPrivateMarketplaceStatus`), and `offers` lists the rows while one does.
 * - The rows are `marketplace_offer_row`, the ubuntu viewer's (the port's catalogue is the ubuntu
 *   one), filled as `offerRow` says; `refresh` moves to end where the rows do.
 * - Buy opens the purchase confirmation for a received open offer (`buyPrivateMarketplaceOffer`);
 *   take back confirms first (`takeBackPrivateMarketplaceOffer`). A button whose offer is waiting
 *   for its answer is disabled.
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

    // Until `open` has run, the window shows what it shows right after: a list being asked for.
    const offers = open ? storedOffers : undefined;
    const status = getPrivateMarketplaceStatus(offers, open && storedLoadFailed, t);
    const items: TemplateItem[] = [];
    const rowLayout: RowLayout = { width: rowElement?.width ?? 0 };

    if (rowElement && direction) {
        const from = getRowPrototype(rowElement);

        for (const offer of offers ?? []) {
            items.push(offerRow(from, rowLayout, offer, direction, pending, friends, wallItems, t, () => buyPrivateMarketplaceOffer(store, createPrivateMarketplaceOfferData(offer)), () => takeBackPrivateMarketplaceOffer(send, store, offer.offerId)));
        }
    }

    // `refresh`: the list of the window's direction asked for again.
    const refreshList = () => {
        if (direction) requestPrivateMarketplaceOffers(send, store, direction);
    };

    /**
     * `open`'s `width` / `height` to the container, then `render`'s rows' width and `refresh.x`: where
     * the rows end. The list's visible part is read before the rows go in, so without a scrollbar
     * they may bring - which the bundled one's 17 pixels leave at the template's 340 all the same.
     */
    const arrange = (windows: TemplateWindows) => {
        fitWidgetView(windows);

        const list = windows.find('offers');
        const refresh = windows.find('refresh');
        const visible = innerList(list) ?? list;

        if (!list || !visible || !rowElement) return;

        rowLayout.width = Math.min(rowElement.width, visible.width);
        refresh?.setX(list.x + rowLayout.width - refresh.width);
    };

    useCatalogWidgetView(templates && (ready
        ? {
                template: 'private_marketplace_offers',
                bindings: {
                    refresh: { caption: t('generic.refresh', 'Refresh'), onPointerTap: refreshList },
                    status: { visible: status.statusVisible, caption: status.statusText },
                    offers: { visible: status.listVisible, items },
                },
                arrange,
            }
        : { bindings: {}, removed: true }));

    return null;
};
