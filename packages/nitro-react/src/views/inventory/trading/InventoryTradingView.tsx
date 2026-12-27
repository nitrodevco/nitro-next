/**
 * The user-to-user trade docked under the inventory's pages (`TradingView`,
 * `inventory_trading_xml`). Each side has nine cells, the furni stacks first, then the collectibles.
 * Pressing one of your own filled cells takes the stack back out, and hovering a filled cell on
 * either side opens the item popup. A side that may not trade shows a notice instead of its grid.
 * `silver_container` shows only for a web3 trade.
 *
 * The popup for the other side's credits (`CreditTradingItem`) is not reached: this trade's offers
 * carry no credit items.
 */
import { ITradeNftAsset } from '@nitrodevco/nitro-packets';
import { FederatedPointerEvent } from 'pixi.js';

import { addTradingSilverFee, getCollectibleProductName, pressTradingAccept, pressTradingCancel, productImageWidgetPreview, requestRemoveItemFromTrading, requestSongInfoWithoutSamples } from '#base/commands';
import { COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL, wrapBaseItem } from '#base/context/collectibles';
import { useWebSocketContext } from '#base/context/communication';
import { getTradingItemsTotal, hasTradingOffer, INVENTORY_FURNI_CATEGORY_TRAX_SONG, INVENTORY_TRADING_MAX_ITEMS, INVENTORY_TRADING_STATE_CONFIRMED, INVENTORY_TRADING_STATE_CONFIRMING, INVENTORY_TRADING_STATE_COUNTDOWN, INVENTORY_TRADING_STATE_READY, INVENTORY_TRADING_STATE_RUNNING, InventoryFurniGroup, InventoryTradingUser, isTradingFeeReached, peekInventoryFurni, useInventoryStore } from '#base/context/inventory';
import { useSoundStore } from '#base/context/sound';
import { useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { Template, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useTemplateLibrary } from '#base/theme';

import { INVENTORY_LIBRARY, inventoryTemplateId } from '../inventoryPage';
import { fixTradeItemWindow, getInventoryFurniIconUrl, inventoryFurniThumbBindings, inventoryNftThumbBindings } from '../inventoryThumbs';
import { InventoryTradingItemPopup, InventoryTradingItemPopupContent } from './InventoryTradingItemPopup';
import { INVENTORY_TRADING_SECTION_GAP, useInventoryTradingSections } from './inventoryTradingLayout';
import { useInventoryTradingItemName } from './useInventoryTradingItemName';
import { useInventoryTradingItemPopup } from './useInventoryTradingItemPopup';

const THUMB_TEMPLATE = inventoryTemplateId('inventory_thumb_xml');
const NFT_THUMB_TEMPLATE = inventoryTemplateId('inventory_thumb_nft_xml');

const LOCKED_ICON = 'habbo-window-manager-com-inventory_trading_trading_locked_icon';
const UNLOCKED_ICON = 'habbo-window-manager-com-inventory_trading_trading_unlocked_icon';

/** The silver total is black once the fee is met, red while it is not. */
const SILVER_MET_COLOR = '000000';
const SILVER_SHORT_COLOR = 'AC232A';

/** What a cell holds: a stack of furni or one collectible. */
type TradingSlotContent =
    | { kind: 'furni'; group: InventoryFurniGroup }
    | { kind: 'nft'; asset: ITradeNftAsset };

/** A furni group's thumb, with the seen grey ground and no selection outline. */
const furniThumb = (group: InventoryFurniGroup, template: Template): TemplateItem => ({
    key: `group-${group.id}`,
    from: template,
    bindings: inventoryFurniThumbBindings(group, { selected: false, unseen: false, showRecyclable: false }),
    arrange: fixTradeItemWindow,
});

/** A collectible's thumb: one copy, unselected. */
const nftThumb = (asset: ITradeNftAsset, template: Template): TemplateItem => ({
    key: `nft-${asset.assetId}`,
    from: template,
    bindings: inventoryNftThumbBindings(asset, 1, false),
    arrange: fixTradeItemWindow,
});

/** The song a song disk's stack holds (`peek().extra`), or 0. */
const getTraxSongId = (content: TradingSlotContent): number => (((content.kind === 'furni') && (content.group.category === INVENTORY_FURNI_CATEGORY_TRAX_SONG)) ? (peekInventoryFurni(content.group)?.extra ?? 0) : 0);

/** A side's offer in grid order: the furni groups, then the collectibles. */
const offeredContents = (user: InventoryTradingUser): TradingSlotContent[] => [
    ...user.groups.map((group): TradingSlotContent => ({ kind: 'furni', group })),
    ...user.nftItems.map((asset): TradingSlotContent => ({ kind: 'nft', asset })),
];

export const InventoryTradingView = () => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const state = useInventoryStore(x => x.tradingState);
    const ownUser = useInventoryStore(x => x.tradingOwnUser);
    const otherUser = useInventoryStore(x => x.tradingOtherUser);
    const countdown = useInventoryStore(x => x.tradingCountdown);
    const requiredSilverFee = useInventoryStore(x => x.tradingRequiredSilverFee);
    const playerSilver = useInventoryStore(x => x.tradingPlayerSilver);
    const otherPlayerSilver = useInventoryStore(x => x.tradingOtherPlayerSilver);
    const ownSilverBalance = useUserStore(x => x.silver);
    const getItemName = useInventoryTradingItemName();
    const songInfoById = useSoundStore(x => x.songInfoById);
    const templates = useTemplateLibrary(INVENTORY_LIBRARY);
    const { showSilver, showHighlight, warningsEnabled } = useInventoryTradingSections();
    const popup = useInventoryTradingItemPopup<TradingSlotContent>();

    const thumbTemplate = templates?.[THUMB_TEMPLATE];
    const nftThumbTemplate = templates?.[NFT_THUMB_TEMPLATE];

    if (!thumbTemplate || !nftThumbTemplate) return null;

    /** The popup's name: the furni's own, or the collectible's product name. */
    const getSlotName = (content: TradingSlotContent): string => {
        if (content.kind === 'nft') return getCollectibleProductName(wrapBaseItem(content.asset));

        const song = songInfoById[getTraxSongId(content)];

        return song ? t('songdisc.info', 'songdisc.info', { name: song.songName, author: song.creator }) : getItemName(content.group);
    };

    /**
     * A song the session does not know is asked for on hover, and the furni's name is kept until it
     * comes.
     */
    const showSlotPopup = (content: TradingSlotContent, target: FederatedPointerEvent['currentTarget']) => {
        const songId = getTraxSongId(content);

        if ((songId > 0) && !songInfoById[songId]) requestSongInfoWithoutSamples(songId);

        popup.show(content, target);
    };

    const getSlotPopupContent = (content: TradingSlotContent): InventoryTradingItemPopupContent => {
        if (content.kind === 'nft') return { kind: 'nft', preview: productImageWidgetPreview(wrapBaseItem(content.asset), COLLECTIBLE_PREVIEW_EASTER_EGG_INITIAL).preview };

        const stuffData = peekInventoryFurni(content.group)?.stuffData ?? content.group.stuffData;

        return { kind: 'furni', imageUrl: getInventoryFurniIconUrl(content.group), uniqueSerialNumber: stuffData.uniqueNumber, uniqueSeriesSize: stuffData.uniqueSeries };
    };

    /** The grid's nine cells, each filled one holding its thumb. */
    const gridItems = (user: InventoryTradingUser, own: boolean): TemplateItem[] => {
        const offered = offeredContents(user);

        return Array.from({ length: INVENTORY_TRADING_MAX_ITEMS }, (unused, index): TemplateItem => {
            const content = offered[index];

            return {
                key: `cell-${index}`,
                from: own ? '#OWN_USER_ITEM' : '#OTHER_USER_ITEM',
                bindings: {
                    '': {
                        added: content ? [ (content.kind === 'furni') ? furniThumb(content.group, thumbTemplate) : nftThumb(content.asset, nftThumbTemplate) ] : undefined,
                        // On the own side, the cell's id is the group's index.
                        onPointerTap: (own && content) ? () => requestRemoveItemFromTrading(send, index) : undefined,
                        onPointerOver: content ? (event: FederatedPointerEvent) => showSlotPopup(content, event.currentTarget) : undefined,
                        onPointerOut: popup.hideDelayed,
                    },
                },
            };
        });
    };

    const feeReached = isTradingFeeReached(requiredSilverFee, playerSilver, otherPlayerSilver);
    const anyOffer = hasTradingOffer(ownUser) || hasTradingOffer(otherUser);

    const acceptEnabled = ((state === INVENTORY_TRADING_STATE_READY) || (state === INVENTORY_TRADING_STATE_RUNNING))
        ? (anyOffer && feeReached)
        : (state === INVENTORY_TRADING_STATE_CONFIRMING);

    const acceptCaption = (() => {
        switch (state) {
            case INVENTORY_TRADING_STATE_RUNNING:
                return ownUser.accepts ? t('inventory.trading.modify') : t('inventory.trading.accept');
            case INVENTORY_TRADING_STATE_COUNTDOWN:
                return t('inventory.trading.countdown', '', { counter: String(Math.max(0, countdown)) });
            // The confirmed state leaves the caption that confirming set.
            case INVENTORY_TRADING_STATE_CONFIRMING:
            case INVENTORY_TRADING_STATE_CONFIRMED:
                return t('inventory.trading.confirm');
            default:
                return t('inventory.trading.accept');
        }
    })();

    const helpText = (() => {
        switch (state) {
            case INVENTORY_TRADING_STATE_RUNNING:
                // With neither side able to trade the help text says so instead.
                if (!ownUser.canTrade && !otherUser.canTrade) return t('inventory.trading.warning.both_accounts_disabled');

                return t('inventory.trading.info.add');
            case INVENTORY_TRADING_STATE_COUNTDOWN:
            case INVENTORY_TRADING_STATE_CONFIRMING:
                return t('inventory.trading.info.confirm');
            case INVENTORY_TRADING_STATE_CONFIRMED:
                return t('inventory.trading.info.waiting');
            default:
                return '';
        }
    })();

    // The silver buttons work only while the trade is still being put together.
    const silverEditable = (state === INVENTORY_TRADING_STATE_READY) || (state === INVENTORY_TRADING_STATE_RUNNING);
    const totalSilver = playerSilver + otherPlayerSilver;

    const bindings: TemplateBindings = {
        help_text: { caption: helpText, visible: true },

        '#OTHER_USER_NAME': { caption: otherUser.userName },
        '#OWN_USER_LOCK': { asset: ownUser.accepts ? LOCKED_ICON : UNLOCKED_ICON },
        '#OTHER_USER_LOCK': { asset: otherUser.accepts ? LOCKED_ICON : UNLOCKED_ICON },

        info_text_0: { visible: ownUser.notice !== undefined, caption: ownUser.notice ? t(ownUser.notice) : '' },
        item_grid_0: { visible: ownUser.notice === undefined, items: gridItems(ownUser, true) },
        info_text_1: { visible: otherUser.notice !== undefined, caption: otherUser.notice ? t(otherUser.notice) : '' },
        item_grid_1: { visible: otherUser.notice === undefined, items: gridItems(otherUser, false) },

        silver_container: { visible: showSilver },
        your_silver: { caption: String(playerSilver) },
        other_silver: { caption: String(otherPlayerSilver) },
        silver_progress_html: { caption: `<font color="#${feeReached ? SILVER_MET_COLOR : SILVER_SHORT_COLOR}">${totalSilver}</font>/${requiredSilverFee}` },
        silver_minus_button: { disabled: (playerSilver <= 0) || !silverEditable, onPointerTap: () => addTradingSilverFee(send, false) },
        silver_plus_button: { disabled: (totalSilver >= requiredSilverFee) || (playerSilver >= ownSilverBalance) || !silverEditable, onPointerTap: () => addTradingSilverFee(send, true) },

        info_border_highlighted: { visible: showHighlight },
        info_text_highlighted: { visible: showHighlight, caption: showHighlight ? t('inventory.trading.warning.credits') : '' },

        button_accept: { caption: acceptCaption, disabled: !acceptEnabled, onPointerTap: () => pressTradingAccept(send) },
        button_cancel: { disabled: showSilver && (state === INVENTORY_TRADING_STATE_CONFIRMED), onPointerTap: () => pressTradingCancel(send) },

        ...(showSilver && {
            silver_fee_info_text: { caption: t((requiredSilverFee <= 0) ? 'inventory.trading.note_silver_fee_free_temporarily' : 'inventory.trading.note_silver_fee') },
        }),

        ...(warningsEnabled && {
            content_text_1_a: { caption: t('inventory.trading.info.itemcount', '', { value: String(getTradingItemsTotal(ownUser)) }) },
            content_text_1_b: { caption: t('inventory.trading.info.creditvalue', '', { value: String(ownUser.numCredits) }) },
            content_text_2_a: { caption: t('inventory.trading.info.itemcount', '', { value: String(getTradingItemsTotal(otherUser)) }) },
            content_text_2_b: { caption: t('inventory.trading.info.creditvalue', '', { value: String(otherUser.numCredits) }) },
        }),
    };

    const arrange = ({ root }: TemplateWindows) => {
        const window = root();

        if (!window) return;

        let y = 0;
        let lowest = 0;

        for (const child of window.children) {
            if (!child.visible || (child.height <= 0)) continue;

            child.setY(y);
            y += child.height + INVENTORY_TRADING_SECTION_GAP;
            lowest = Math.max(lowest, child.y + child.height);
        }

        window.setHeight(lowest);
    };

    return (
        <>
            <TemplateWindow
                id={inventoryTemplateId('inventory_trading_xml')}
                bindings={bindings}
                arrange={arrange}
            />
            {popup.target && (
                <InventoryTradingItemPopup
                    anchor={popup.target.anchor}
                    name={getSlotName(popup.target.item)}
                    content={getSlotPopupContent(popup.target.item)}
                    onDismiss={popup.hide}
                />
            )}
        </>
    );
};
