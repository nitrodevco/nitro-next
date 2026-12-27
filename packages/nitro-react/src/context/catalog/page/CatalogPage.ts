/**
 * The catalogue page on show (`CatalogPage`), minus its window: the layout code, the localization
 * and offers `CatalogPageMessage` brought, and the page's widget event dispatcher.
 * `views/catalog/page/CatalogPageView` draws it.
 *
 * `initialOfferId` is the offer selected once the page is built. `selectedOfferId` is not Flash's:
 * Flash keeps a page's widgets alive while the catalogue is closed, but they are unmounted here, so
 * the view selects the last offer again when it rebuilds them on reopening.
 */
import { CatalogTypeEnum, IActivePage, ICatalogPageLocalization, IPurchasableOffer } from '@nitrodevco/nitro-api';

import { getOfferProduct } from '#base/utils';

import { AnyCatalogWidgetEvent, CatalogWidgetEventDispatcher, CatalogWidgetEventEnum } from './CatalogWidgetEvents';

/**
 * The page id in search mode, a literal in Flash, which `HabboCatalog.showPurchaseConfirmation` maps
 * back to a page.
 */
export const CATALOG_SEARCH_PAGE_ID = -12345678;

export interface ICatalogItemGrid {
    select: (offer: IPurchasableOffer, notifyColours: boolean) => void;
}

export class CatalogPage implements IActivePage {
    public static readonly MODE_NORMAL = 0;
    public static readonly MODE_SEARCH = 1;

    public readonly events = new CatalogWidgetEventDispatcher();
    /** `MODE_NORMAL`, or `MODE_SEARCH` for the search results page. */
    public readonly mode: number;

    private _itemGrid: ICatalogItemGrid | undefined = undefined;
    private _selectedOfferId = -1;

    constructor(
        private readonly _pageId: number,
        public readonly layoutCode: string,
        public readonly localization: ICatalogPageLocalization,
        public readonly offers: IPurchasableOffer[],
        public readonly acceptSeasonCurrencyAsCredits: boolean,
        public readonly catalogType: CatalogTypeEnum,
        public readonly initialOfferId: number = -1,
        mode: number = -1,
    ) {
        this.mode = (mode === -1) ? CatalogPage.MODE_NORMAL : mode;

        for (const offer of offers) offer.page = this;

        this.events.addEventListener(CatalogWidgetEventEnum.SELECT_PRODUCT, (event) => {
            this._selectedOfferId = event.offer.offerId;
        });
    }

    public get pageId(): number {
        return (this.mode === CatalogPage.MODE_SEARCH) ? CATALOG_SEARCH_PAGE_ID : this._pageId;
    }

    public get isBuilderPage(): boolean {
        return (this.catalogType === CatalogTypeEnum.BuildersClub);
    }

    /** Every page but the sold limited items lets an offer be dragged into the room. */
    public get allowDragging(): boolean {
        return (this.layoutCode !== 'sold_ltd_items');
    }

    public get selectedOfferId(): number {
        return this._selectedOfferId;
    }

    /** The item grid widget registers itself while it is mounted; the answer unregisters it. */
    public registerItemGrid(grid: ICatalogItemGrid): () => void {
        this._itemGrid = grid;

        return () => {
            if (this._itemGrid === grid) this._itemGrid = undefined;
        };
    }

    /**
     * Selects the offer through the item grid, which tells the widgets; a page with no item grid
     * selects nothing. Flash also focuses the trophy page's `input_text`; the text input widget does
     * that itself when it mounts, not on a later re-selection.
     */
    public selectOffer(offerId: number): void {
        if (!this._itemGrid || (offerId <= -1)) return;

        for (const offer of this.offers) {
            if (offer.offerId === offerId) this._itemGrid.select(offer, true);
        }
    }

    /**
     * Sends `WIDGETS_INITIALIZED`, then selects the offer the page was opened for, or on reopening
     * the one last selected. A widget's own pick on `WIDGETS_INITIALIZED` only tells the widgets: no
     * grid item activates, so it is not an offer to select again.
     */
    public initializeWidgets(): void {
        const lastSelectedOfferId = this._selectedOfferId;

        this.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.WIDGETS_INITIALIZED });
        this._selectedOfferId = lastSelectedOfferId;
        this.selectOffer((lastSelectedOfferId > -1) ? lastSelectedOfferId : this.initialOfferId);
    }

    public dispatchWidgetEvent(event: AnyCatalogWidgetEvent): boolean {
        return this.events.dispatchEvent(event);
    }

    /**
     * A limited offer's remaining count changed. The product is replaced, not written to, as offers
     * are shared data, and the widgets hear of it through `ProductOfferUpdatedEvent`.
     */
    public updateLimitedItemsLeft(offerId: number, left: number): void {
        for (const offer of this.offers) {
            if (offer.offerId !== offerId) continue;

            const index = offer.products.indexOf(getOfferProduct(offer)!);

            if (index >= 0) offer.products[index] = { ...offer.products[index], uniqueLeft: left };

            this.events.dispatchEvent({ type: CatalogWidgetEventEnum.PRODUCT_OFFER_UPDATED, offer });

            return;
        }
    }

    /**
     * The parameter an offer's product is placed or bought with. Replaced, not written to, as offers
     * are shared data.
     */
    public setProductExtraParam(offer: IPurchasableOffer, extraParam: string): void {
        const index = offer.products.indexOf(getOfferProduct(offer)!);

        if (index >= 0) offer.products[index] = { ...offer.products[index], extraParam };
    }

    public dispose(): void {
        this._itemGrid = undefined;
        this.events.dispose();
    }
}
