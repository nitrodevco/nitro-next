/**
 * The purchase confirmation dialog (`PurchaseConfirmationDialog`) and what the page's purchase
 * widget collected for it.
 *
 * - `isPurchasing`: waiting for the server's answer, with buy and cancel disabled. Every answer
 *   clears it, so a refused purchase can be tried again.
 * - `purchaseDialogView`: `confirmation` until a gift purchase's buy button swaps in `gift`, with a
 *   default box picked at random for when none is chosen.
 * - `giveGiftEnabled`: off once the gift is sent, on again when the receiver is not found or the
 *   purse is short.
 * - `purchaseWidgetState` is not Flash's: a hidden window's widgets are unmounted here, and a drag
 *   into the room hides the catalogue, so the purchase widget records what it would buy with and
 *   `useCatalogPurchaseFlow` answers `INIT_PURCHASE` from it.
 * - `purchaseIconNode`: the confirmation's `product_image` while it shows, which flies into the
 *   toolbar on success.
 */
import { IObjectData, IPetCustomPart, IPurchasableOffer, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { Container as PixiContainer } from 'pixi.js';
import { StateCreator } from 'zustand';

/** What a pet picture is rendered from (`getPetImage`). */
export interface PetImageRequest {
    readonly typeId: number;
    readonly paletteId: number;
    readonly color: number;
    /** The render direction in degrees. */
    readonly direction: number;
    /** When none are passed (`null` in Flash) no part count is written at all. */
    readonly customParts?: readonly IPetCustomPart[];
    /** A monster plant's growth stage (`grw<level>` / `std`). */
    readonly posture?: string;
    /** 64 (the catalogue's) unless given; `PetImageUtility` asks for 32. */
    readonly scale?: RoomGeometryScaleType.ZoomedIn | RoomGeometryScaleType.ZoomedOut;
    /** The head alone, which Flash asks for by passing `false`. */
    readonly headOnly?: boolean;
}

export interface CatalogPurchaseRequest {
    readonly offer: IPurchasableOffer;
    /** The page the purchase is sent for: a search result's own page, never the search page's id. */
    readonly pageId: number;
    readonly extraParameter: string;
    readonly quantity: number;
    readonly stuffData: IObjectData | undefined;
    /** The name the gift dialog starts with: the caller's, else the catalogue's gift receiver. */
    readonly receiverName: string | undefined;
    /** The buy button reads "gift" and opens the gift dialog instead of buying. */
    readonly asGift: boolean;
    /**
     * The picture the pets widgets pass, shown in place of the product's own. Carried as the render
     * request, so the dialog renders and owns its own copy.
     */
    readonly previewImage: PetImageRequest | undefined;
    /**
     * A snowwar game token offer (`gameTokensStore`), which skips the purse check, has no product,
     * and is bought with `purchaseGameTokensOffer(extraParameter)`.
     */
    readonly isGameTokensOffer: boolean;
}

/** What the purchase widget would buy with, recorded for the page it belongs to. */
export interface CatalogPurchaseWidgetState {
    /** A record for any other page is stale. */
    readonly page: object;
    readonly offer: IPurchasableOffer | undefined;
    readonly additionalParameters: string;
    readonly quantity: number;
    readonly stuffData: IObjectData | undefined;
}

export type CatalogPurchaseDialogView = 'confirmation' | 'gift';

type State = {
    activePurchase: CatalogPurchaseRequest | undefined;
    isPurchasing: boolean;
    purchaseDialogView: CatalogPurchaseDialogView;
    giftDefaultStuffType: number;
    giveGiftEnabled: boolean;
    purchaseWidgetState: CatalogPurchaseWidgetState | undefined;
    purchaseIconNode: PixiContainer | undefined;
};

type Actions = {
    setActivePurchase: (activePurchase: CatalogPurchaseRequest | undefined) => void;
    setIsPurchasing: (isPurchasing: boolean) => void;
    /** The gift window replaces the confirmation, with its default box. */
    openGiftDialog: (giftDefaultStuffType: number) => void;
    setGiveGiftEnabled: (giveGiftEnabled: boolean) => void;
    setPurchaseWidgetState: (purchaseWidgetState: CatalogPurchaseWidgetState | undefined) => void;
    setPurchaseIconNode: (purchaseIconNode: PixiContainer | undefined) => void;
};

export const CatalogPurchaseSliceInitialState: State = {
    activePurchase: undefined,
    isPurchasing: false,
    purchaseDialogView: 'confirmation',
    giftDefaultStuffType: 0,
    giveGiftEnabled: true,
    purchaseWidgetState: undefined,
    purchaseIconNode: undefined,
};

export type CatalogPurchaseSlice = State & Actions;

export const createCatalogPurchaseSlice: StateCreator<CatalogPurchaseSlice, [], [], CatalogPurchaseSlice> = set => ({
    ...CatalogPurchaseSliceInitialState,
    // A new offer is a new confirmation window; no offer closes it.
    setActivePurchase: activePurchase => set({ activePurchase, isPurchasing: false, purchaseDialogView: 'confirmation', giveGiftEnabled: true }),
    setIsPurchasing: isPurchasing => set({ isPurchasing }),
    openGiftDialog: giftDefaultStuffType => set({ purchaseDialogView: 'gift', giftDefaultStuffType }),
    setGiveGiftEnabled: giveGiftEnabled => set({ giveGiftEnabled }),
    setPurchaseWidgetState: purchaseWidgetState => set({ purchaseWidgetState }),
    setPurchaseIconNode: purchaseIconNode => set({ purchaseIconNode }),
});
