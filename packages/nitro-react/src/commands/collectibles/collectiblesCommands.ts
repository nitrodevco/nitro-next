/**
 * The collectibles hub's controller (`CollectiblesController`): its names, types and previews. Each
 * window's logic is in its own `collectibles*Commands` module beside it, and the packets they answer
 * are handled in `handlers/collectibles`.
 *
 * The companion server (turbo-cloud) answers none of these requests, so against it the hub stays on
 * its loading views.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import { ProgressTreasureHuntComposer } from '@nitrodevco/nitro-packets';
import { GetAvatarRenderManager } from '@nitrodevco/nitro-renderer';

import { GetChatStyleLibrary } from '#base/chat';
import {
    COLLECTIBLE_PREVIEW_NONE,
    COLLECTIBLE_PRODUCT_TYPE_BADGE,
    COLLECTIBLE_PRODUCT_TYPE_CHAT_STYLE,
    COLLECTIBLE_PRODUCT_TYPE_CLOTHING,
    COLLECTIBLE_PRODUCT_TYPE_EFFECT,
    COLLECTIBLE_PRODUCT_TYPE_FLOOR,
    COLLECTIBLE_PRODUCT_TYPE_PET,
    COLLECTIBLE_PRODUCT_TYPE_UNKNOWN,
    COLLECTIBLE_PRODUCT_TYPE_WALL,
    CollectiblePreview,
    CollectiblePreviewEasterEgg,
    CollectibleProductInfo,
    collectiblesStore,
} from '#base/context/collectibles';
import { Send } from '#base/context/communication';
import { notificationStore } from '#base/context/notifications';
import { systemStore, translate as t } from '#base/context/system';
import { userStore } from '#base/context/user';
import { getBadgeName, getFurnitureData, openWebPage } from '#base/utils';

const COLLECTIBLES_NOTIFICATION_ICON = 'icon_curator_stamp_large_png';
export const notifyCollectibles = (text: string) => notificationStore.getState().addNotification(text, 'info', COLLECTIBLES_NOTIFICATION_ICON);

/** A link of the info tab's texts. */
export const openCollectiblesHtmlLink = (link: string) => openWebPage(link);

// Names, types and previews.

/** Wallpaper (3001), floor (3002) and landscape (4057) are not drawn as wall items. */
const tempCategoryMapping = (category: string, id: number): number => {
    if (category === 'S') return 1;

    if (category === 'I') {
        if (id === 3001) return 2;
        if (id === 3002) return 3;
        if (id === 4057) return 4;
    }

    return 1;
};

export const getCollectibleProductType = (info: CollectibleProductInfo | null): string => {
    if (!info) return 'unknown';

    switch (info.productTypeId) {
        case COLLECTIBLE_PRODUCT_TYPE_WALL: return t('product.type.wall');
        case COLLECTIBLE_PRODUCT_TYPE_FLOOR: return t('product.type.room');
        case COLLECTIBLE_PRODUCT_TYPE_EFFECT: return t('product.type.effect');
        case COLLECTIBLE_PRODUCT_TYPE_BADGE: return t('product.type.badge');
        case COLLECTIBLE_PRODUCT_TYPE_CHAT_STYLE: return t('product.type.chatstyle');
        case COLLECTIBLE_PRODUCT_TYPE_PET: return t('product.type.pets');
        case COLLECTIBLE_PRODUCT_TYPE_CLOTHING: return t('product.type.clothing');
        default: return 'Unknown';
    }
};

/** A clothing item is a floor furni in the furni data. */
export const getCollectibleProductName = (info: CollectibleProductInfo | null): string => {
    if (!info) return 'unknown';

    const { floorItems, wallItems } = systemStore.getState();

    switch (info.productTypeId) {
        case COLLECTIBLE_PRODUCT_TYPE_UNKNOWN: return 'unknown';
        case COLLECTIBLE_PRODUCT_TYPE_WALL: return wallItems[parseInt(info.itemTypeId)]?.localizedName ?? '(missing wall item)';
        case COLLECTIBLE_PRODUCT_TYPE_FLOOR:
        case COLLECTIBLE_PRODUCT_TYPE_CLOTHING: return floorItems[parseInt(info.itemTypeId)]?.localizedName ?? '(missing floor item)';
        case COLLECTIBLE_PRODUCT_TYPE_EFFECT: return t(`fx_${info.itemTypeId}`);
        case COLLECTIBLE_PRODUCT_TYPE_BADGE: return getBadgeName(t, info.itemTypeId);
        case COLLECTIBLE_PRODUCT_TYPE_CHAT_STYLE: return t('product.type.chatstyle');
        case COLLECTIBLE_PRODUCT_TYPE_PET: return t(`pet.type.${info.itemTypeId}`);
        default:
            NitroLogger.log('[CollectiblesController] Can not yet handle this type of product: ');

            return '(missing)';
    }
};

/** `none` when the furni data has no such type. */
const getFurniPreview = (info: CollectibleProductInfo, isWallItem: boolean, icon: boolean): CollectiblePreview => {
    const data = getFurnitureData(systemStore.getState(), parseInt(info.itemTypeId), isWallItem);

    if (!data) return COLLECTIBLE_PREVIEW_NONE;

    if (isWallItem && (tempCategoryMapping('I', data.id) !== 1)) return COLLECTIBLE_PREVIEW_NONE;

    return { kind: 'furni', classId: data.id, className: data.className, colorIndex: data.colorIndex ?? 0, isWallItem, icon };
};

/** What a grid item's previewer shows. */
export const getCollectiblePreviewIcon = (info: CollectibleProductInfo | null): CollectiblePreview => {
    if (!info) return { kind: 'unknown' };

    switch (info.productTypeId) {
        case COLLECTIBLE_PRODUCT_TYPE_UNKNOWN: return { kind: 'unknown' };
        case COLLECTIBLE_PRODUCT_TYPE_WALL: return getFurniPreview(info, true, true);
        case COLLECTIBLE_PRODUCT_TYPE_FLOOR:
        case COLLECTIBLE_PRODUCT_TYPE_CLOTHING: return getFurniPreview(info, false, true);
        case COLLECTIBLE_PRODUCT_TYPE_EFFECT: return { kind: 'effect_icon', effectId: parseInt(info.itemTypeId) };
        case COLLECTIBLE_PRODUCT_TYPE_BADGE: return { kind: 'badge', badgeCode: info.itemTypeId };
        case COLLECTIBLE_PRODUCT_TYPE_CHAT_STYLE: return { kind: 'chat_style_selector', styleId: parseInt(info.itemTypeId) };
        case COLLECTIBLE_PRODUCT_TYPE_PET: return { kind: 'pet', figure: info.petFigureString };
        default:
            NitroLogger.log('[CollectiblesController] Can not yet handle this type of product: ');

            return COLLECTIBLE_PREVIEW_NONE;
    }
};

/** None when there is no style to draw. */
const getChatItemPreview = (styleId: number, userName: string | null = null): CollectiblePreview => {
    if (!GetChatStyleLibrary().getStyle(styleId)) return COLLECTIBLE_PREVIEW_NONE;

    return { kind: 'chat_style_bubble', styleId, userName: userName ?? userStore.getState().name };
};

/** The easter egg names of a chat style previewed this many times in a row. */
const EASTER_EGG_NAMES: Record<number, string> = { 7: 'Evil Frank', 10: 'Bonne Blonde', 15: 'Furni fairy', 22: 'Wacky Wired', 35: 'Quacky duck', 70: 'Pixel poo', 100: 'Bobba filtered' };

export interface PreviewImageResult {
    preview: CollectiblePreview;
    easterEgg: CollectiblePreviewEasterEgg;
}

/**
 * With `send` it is the controller's, whose easter egg also steps the `wf15` treasure hunt when
 * "Wacky Wired" names the Pixel style (1020); without, `ProductImageWidget`'s. `easterEgg` is the
 * calling previewer's counter.
 */
export const previewImage = (info: CollectibleProductInfo | null, easterEgg: CollectiblePreviewEasterEgg, send?: Send): PreviewImageResult => {
    if (!info) return { preview: { kind: 'unknown' }, easterEgg };

    const count = ((info.productTypeId === easterEgg.productTypeId) && (info.itemTypeId === easterEgg.itemTypeId)) ? (easterEgg.count + 1) : 1;
    const nextEasterEgg = { productTypeId: info.productTypeId, itemTypeId: info.itemTypeId, count };

    if (info.productTypeId === COLLECTIBLE_PRODUCT_TYPE_CHAT_STYLE) {
        const name = EASTER_EGG_NAMES[count] ?? '';

        if (name !== '') {
            const preview = getChatItemPreview(parseInt(info.itemTypeId), name);

            if (preview.kind !== 'none') {
                const prefix = name.substring(0, 3);

                if (send && (name.indexOf('red') === 8) && (info.itemTypeId === '1020')) send(new ProgressTreasureHuntComposer({ huntId: 'wf15', token: prefix + prefix + prefix + prefix + prefix }));

                return { preview, easterEgg: nextEasterEgg };
            }
        }
    }

    const { figure, sex } = userStore.getState();

    switch (info.productTypeId) {
        case COLLECTIBLE_PRODUCT_TYPE_UNKNOWN: return { preview: { kind: 'unknown' }, easterEgg: nextEasterEgg };
        case COLLECTIBLE_PRODUCT_TYPE_WALL: return { preview: getFurniPreview(info, true, false), easterEgg: nextEasterEgg };
        case COLLECTIBLE_PRODUCT_TYPE_FLOOR: return { preview: getFurniPreview(info, false, false), easterEgg: nextEasterEgg };
        case COLLECTIBLE_PRODUCT_TYPE_EFFECT: return { preview: (info.itemTypeId === '') ? COLLECTIBLE_PREVIEW_NONE : { kind: 'effect', figure, gender: sex, effectId: parseInt(info.itemTypeId) }, easterEgg: nextEasterEgg };
        case COLLECTIBLE_PRODUCT_TYPE_BADGE: return { preview: { kind: 'badge', badgeCode: info.itemTypeId }, easterEgg: nextEasterEgg };
        case COLLECTIBLE_PRODUCT_TYPE_CHAT_STYLE: return { preview: getChatItemPreview(parseInt(info.itemTypeId)), easterEgg: nextEasterEgg };
        case COLLECTIBLE_PRODUCT_TYPE_PET: return { preview: { kind: 'pet', figure: info.petFigureString }, easterEgg: nextEasterEgg };
        case COLLECTIBLE_PRODUCT_TYPE_CLOTHING: return { preview: { kind: 'avatar', figure: GetAvatarRenderManager().getFigureStringWithFigureIds(figure, sex, info.figureSetIds), gender: sex }, easterEgg: nextEasterEgg };
        default:
            NitroLogger.log('[CollectiblesController] Can not yet handle this type of product: ');

            return { preview: COLLECTIBLE_PREVIEW_NONE, easterEgg: nextEasterEgg };
    }
};

/**
 * For a widget outside the collectibles (the catalogue product view's). The caller keeps the
 * returned easter egg memory and passes it back.
 */
export const productImageWidgetPreview = (info: CollectibleProductInfo | null, easterEgg: CollectiblePreviewEasterEgg): PreviewImageResult => previewImage(info, easterEgg);

/** Counts on the controller's own easter egg memory. */
export const controllerPreviewImage = (send: Send, info: CollectibleProductInfo | null): CollectiblePreview => {
    const { previewEasterEgg, patchCollectiblesHub } = collectiblesStore.getState();
    const { preview, easterEgg } = previewImage(info, previewEasterEgg, send);

    patchCollectiblesHub({ previewEasterEgg: easterEgg });

    return preview;
};
