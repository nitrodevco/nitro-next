/**
 * The habbicon actions and the loading of their assets (`HabbiconController`,
 * `HabbiconAssetManager`). Every entry point is gated on `habbicons.enabled`.
 */
import { FurnitureTypeEnum, IPurchasableOffer, NitroLogger } from '@nitrodevco/nitro-api';
import { BuyHabbiconCollectionComposer, BuyHabbiconComposer, ClaimHabbiconComposer, FavoriteHabbiconComposer, GetHabbiconInfoComposer, GetHabbiconShopDataComposer, IHabbiconShopItem, TriggerHabbiconComposer, UnfavoriteHabbiconComposer } from '@nitrodevco/nitro-packets';
import { AvatarLogic, GetAssetManager, HabbiconAssetManager } from '@nitrodevco/nitro-renderer';
import type { Texture } from 'pixi.js';

import { Send } from '#base/context/communication';
import { HabbiconEntryModel, HabbiconSetModel, habbiconsStore } from '#base/context/habbicons';
import { configBoolean, systemStore } from '#base/context/system';
import { textureFromCanvas } from '#base/theme';
import { cutHabbiconFrame, dimHabbiconPreview, getOfferProduct, HABBICON_COLLECTION_ICON_OUTLINE, HABBICONS_COLLECTION_ICONS_SPRITESHEET_FILE, HABBICONS_METADATA_FILE, HABBICONS_SPRITESHEET_FILE, outlineHabbiconBitmap, parseHabbiconMetadata, resolveHabbiconAssetRoot } from '#base/utils';

import { resetPlacedOfferData } from '../catalog/catalogPlacementCommands';

export const habbiconsEnabled = (): boolean => configBoolean('habbicons.enabled');

/**
 * The asset manager name of a habbicon's preview, for a caller that wants it by name (a notification
 * bubble).
 */
export const habbiconPreviewAssetName = (habbiconId: number): string => `habbicon_preview_${habbiconId}`;

/** The unseen habbicons are marked seen and the hub comes up. Nothing is sent. */
export const openHabbiconHub = () => {
    if (!habbiconsEnabled()) return;

    resetUnseenHabbicons();
    systemStore.getState().showWindow('habbicons');
};

/** A request on its way is not repeated; loaded data is asked for again only when forced. */
export const getHabbiconShopData = (send: Send, force: boolean = false) => {
    if (!habbiconsEnabled()) return;

    const { hasLoadedShopData, shopDataRequested, notifyHabbiconChange, setShopDataRequested } = habbiconsStore.getState();

    if (hasLoadedShopData && !force) {
        notifyHabbiconChange('shop');

        return;
    }

    if (shopDataRequested) return;

    send(new GetHabbiconShopDataComposer({}));
    setShopDataRequested(true);
};

/** The answer updates the cached habbicon and its set. */
export const getHabbiconInfo = (send: Send, habbiconId: number) => {
    if (!habbiconsEnabled()) return;

    send(new GetHabbiconInfoComposer({ habbiconId }));
};

/** Goes to the front of the recent ones. */
export const noteHabbiconUsed = (habbiconId: number) => {
    if (!habbiconsEnabled() || (habbiconId <= 0)) return;

    const { addRecentHabbiconId, notifyHabbiconChange } = habbiconsStore.getState();

    addRecentHabbiconId(habbiconId);
    notifyHabbiconChange('recent', habbiconId);
};

export const isUnseenHabbicon = (habbiconId: number): boolean => habbiconsStore.getState().unseenHabbiconIds.includes(habbiconId);

export const getUnseenHabbiconCount = (): number => habbiconsStore.getState().unseenHabbiconIds.length;

/** Nothing is told to the server. */
export const removeUnseenHabbicon = (habbiconId: number) => {
    habbiconsStore.getState().removeUnseenHabbicon(habbiconId);
};

/** Nothing is sent. */
export const resetUnseenHabbicons = () => {
    habbiconsStore.getState().resetUnseenHabbicons();
};

/**
 * Marks it seen and used and shows it over the user in the room; the server answers the room with
 * `RoomUseHabbicon`.
 */
export const triggerHabbicon = (send: Send, habbiconId: number) => {
    removeUnseenHabbicon(habbiconId);
    noteHabbiconUsed(habbiconId);

    send(new TriggerHabbiconComposer({ habbiconId }));
};

/** The purchase result that follows is handled here (`_pendingPurchaseRefresh`). */
export const buyHabbicon = (send: Send, habbiconId: number) => {
    if (!habbiconsEnabled()) return;

    habbiconsStore.getState().setPendingPurchaseRefresh(true);
    send(new BuyHabbiconComposer({ habbiconId }));
};

export const buyHabbiconCollection = (send: Send, collectionId: number) => {
    if (!habbiconsEnabled()) return;

    habbiconsStore.getState().setPendingPurchaseRefresh(true);
    send(new BuyHabbiconCollectionComposer({ collectionId }));
};

/** A claim is answered like a purchase. */
export const claimHabbicon = (send: Send, habbiconId: number) => {
    if (!habbiconsEnabled()) return;

    habbiconsStore.getState().setPendingPurchaseRefresh(true);
    send(new ClaimHabbiconComposer({ habbiconId }));
};

export const favoriteHabbicon = (send: Send, habbiconId: number) => {
    if (!habbiconsEnabled()) return;

    send(new FavoriteHabbiconComposer({ habbiconId }));
};

export const unfavoriteHabbicon = (send: Send, habbiconId: number) => {
    if (!habbiconsEnabled()) return;

    send(new UnfavoriteHabbiconComposer({ habbiconId }));
};

/** Only for a habbicon with a price; an open confirmation is replaced. */
export const openHabbiconPurchaseConfirmation = (item: HabbiconEntryModel) => {
    if (!habbiconsEnabled() || !item.purchasable) return;

    habbiconsStore.getState().openHabbiconPurchase({ mode: 'habbicon', item });
};

/** Only for a set that can be bought. */
export const openHabbiconSetPurchaseConfirmation = (set: HabbiconSetModel) => {
    if (!habbiconsEnabled() || !set.canBuy) return;

    habbiconsStore.getState().openHabbiconPurchase({ mode: 'set', set });
};

export const closeHabbiconPurchaseConfirmation = () => habbiconsStore.getState().closeHabbiconPurchase();

/** The habbicon's state when the user holds it. */
export const tryGetOwnedHabbicon = (habbiconId: number): { habbiconId: number; habbiconState: number } | undefined => {
    const habbiconState = habbiconsStore.getState().ownedHabbicons[habbiconId];

    return (habbiconState === undefined) ? undefined : { habbiconId, habbiconState };
};

export const tryGetShopItem = (habbiconId: number): IHabbiconShopItem | undefined => habbiconsStore.getState().shopItems[habbiconId];

export const isHabbiconOwned = (habbiconId: number): boolean => habbiconsEnabled() && (tryGetOwnedHabbicon(habbiconId) !== undefined);

/** An offer whose product is a `habbicon`, with its id as the extra param. */
export const isHabbiconOfferOwned = (offer: IPurchasableOffer | undefined): boolean => {
    const product = offer ? getOfferProduct(offer) : undefined;

    if (!habbiconsEnabled() || !product || (product.productType !== FurnitureTypeEnum.Habbicon)) return false;

    return isHabbiconOwned(parseInt(product.extraParam, 10));
};

/** Closing it clears a dropped offer. */
export const showHabbiconAlreadyOwnedAlert = () => {
    const { interpolate, showAlert } = systemStore.getState();

    showAlert(interpolate('${catalog.alert.purchaseerror.title}'), interpolate('${habbicon.catalog.already_owned}'), { onClose: () => resetPlacedOfferData() });
};

const fetchBitmap = async (url: string): Promise<ImageBitmap | undefined> => {
    const response = await fetch(url);

    if (!response.ok) return undefined;

    return createImageBitmap(await response.blob());
};

const keepTexture = (name: string, texture: Texture): Texture => {
    GetAssetManager().setTexture(name, texture);

    return texture;
};

/**
 * Loads `habbicons.json` and the two spritesheets from the asset root at once. A failure of the
 * metadata or the habbicon sheet marks the load failed for good; without the collection icons the
 * sets only lack icons. Once all are in, every preview is cut, the room's avatar logic learns the
 * name keys (its spinning duck) and the hub refreshes.
 */
export const loadHabbiconAssets = async () => {
    if (!habbiconsEnabled()) return;

    const { assetRoot, assetsLoadState, startHabbiconAssetsLoad, setHabbiconAssets, failHabbiconAssetsLoad, notifyHabbiconChange } = habbiconsStore.getState();
    const root = resolveHabbiconAssetRoot(systemStore.getState().config);

    if ((root === assetRoot) && (assetsLoadState !== 'idle')) return;

    startHabbiconAssetsLoad(root);

    if (!root.length) {
        NitroLogger.log('[HabbiconAssetManager] Habbicon asset root is not configured.');
        failHabbiconAssetsLoad(root);

        return;
    }

    const [ metadataText, sheet, collectionSheet ] = await Promise.all([
        fetch(root + HABBICONS_METADATA_FILE).then(response => (response.ok ? response.text() : undefined)).catch(() => undefined),
        fetchBitmap(root + HABBICONS_SPRITESHEET_FILE).catch(() => undefined),
        fetchBitmap(root + HABBICONS_COLLECTION_ICONS_SPRITESHEET_FILE).catch(() => undefined),
    ]);

    if ((metadataText === undefined) || !sheet) {
        NitroLogger.log(`[HabbiconAssetManager] Failed to load habbicon asset: ${(metadataText === undefined) ? HABBICONS_METADATA_FILE : HABBICONS_SPRITESHEET_FILE}`);
        failHabbiconAssetsLoad(root);

        return;
    }

    let metadata: ReturnType<typeof parseHabbiconMetadata>;

    try {
        metadata = parseHabbiconMetadata(metadataText);
    } catch (error) {
        NitroLogger.log(`[HabbiconAssetManager] Failed to parse habbicon metadata: ${(error as Error).message}`);
        failHabbiconAssetsLoad(root);

        return;
    }

    if (!collectionSheet) NitroLogger.log('[HabbiconAssetManager] Failed to load habbicon collection icon asset.');

    const previews: Record<number, Texture> = {};
    // The room's bubble draws on canvases, so the cut previews are kept for it.
    const previewCanvases = new Map<number, HTMLCanvasElement>();
    const lockedPreviews: Record<number, Texture> = {};
    const collectionIcons: Record<number, Texture> = {};
    const outlinedCollectionIcons: Record<number, Texture> = {};

    for (const [ id, rect ] of Object.entries(metadata.frames)) {
        const habbiconId = Number(id);
        const canvas = cutHabbiconFrame(sheet, rect);

        if (!canvas) continue;

        previewCanvases.set(habbiconId, canvas);
        previews[habbiconId] = keepTexture(habbiconPreviewAssetName(habbiconId), textureFromCanvas(canvas, habbiconPreviewAssetName(habbiconId)));
        lockedPreviews[habbiconId] = keepTexture(`habbicon_preview_locked_${habbiconId}`, textureFromCanvas(dimHabbiconPreview(canvas), `habbicon_preview_locked_${habbiconId}`));
    }

    if (collectionSheet) {
        for (const [ id, rect ] of Object.entries(metadata.collectionIcons)) {
            const canvas = cutHabbiconFrame(collectionSheet, rect);

            if (!canvas) continue;

            collectionIcons[Number(id)] = keepTexture(`habbicon_collection_icon_${id}`, textureFromCanvas(canvas, `habbicon_collection_icon_${id}`));
            // With a 2 px white outline, for the chat bar.
            outlinedCollectionIcons[Number(id)] = keepTexture(`habbicon_collection_icon_outlined_${id}`, textureFromCanvas(outlineHabbiconBitmap(canvas, HABBICON_COLLECTION_ICON_OUTLINE), `habbicon_collection_icon_outlined_${id}`));
        }
    }

    const directions = Object.fromEntries(Object.entries(metadata.definitions).map(([ id, definition ]) => [ Number(id), definition.direction ]));

    setHabbiconAssets(root, { nameKeys: metadata.nameKeys, previews, lockedPreviews, collectionIcons, outlinedCollectionIcons, directions });

    AvatarLogic.habbiconNameResolver = habbiconId => habbiconsStore.getState().nameKeys[habbiconId];
    HabbiconAssetManager.configure(root, previewCanvases, new Map(Object.entries(metadata.definitions).map(([ id, definition ]) => [ Number(id), definition ])));

    notifyHabbiconChange('owned');
    notifyHabbiconChange('shop');
};
