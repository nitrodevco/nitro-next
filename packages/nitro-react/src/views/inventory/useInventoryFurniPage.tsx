/**
 * The inventory's furni page (`FurniView`): the grid of furni groups with its filters, the preview
 * and details of the selected one, and the action buttons.
 *
 * - Opening it asks for the list unless the one held is current, and for the marketplace
 *   configuration.
 * - While a trade runs the grid drops NFT furni (with `web3trade.enabled`), and while a wired trade
 *   runs what its requirement refuses.
 * - A press on a thumb selects it, and leaving it held drags the furni into the room (not during a
 *   trade). Letting go puts back anything on its way out, and a double click runs the current
 *   action.
 * - The preview, the plaques and the rarity or chest name are of the item `nextItemButton` paged to,
 *   else the last.
 * - Flash asks for the wall item type of a floor item's type id too; here only a wall item is looked
 *   up.
 *
 * A rented item whose time has run out leaves the list in `registerInventoryFurniHandlers`.
 */
import { FurnitureSpecialType, IFurnitureData, IObjectData, MapDataType } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';
import { useEffect, useRef, useState } from 'react';

import {
    cancelInventoryFurniInMover,
    checkFurniInventoryInitialization,
    checkMarketplaceInitialization,
    goToRoom,
    offerSelectedFurniToTrade,
    openRentConfirmationWindow,
    recycleSelectedInventoryFurni,
    requestSelectedFurniPlacement,
    requestSelectedFurniSelling,
    requestSongInfoWithoutSamples,
    showInventoryUseProductSelection,
} from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import {
    canOfferInventoryFurniToWiredTrade,
    compareInventoryFurniGroups,
    getInventoryFurniRecyclableCount,
    getInventoryFurniSecondsToExpiration,
    getInventoryFurniSelectedItem,
    getInventoryFurniTradeableCount,
    getInventoryFurniTypeFilters,
    getInventoryFurniUnlockedCount,
    getNextInventoryFurniItemIndex,
    getStuffDataChestName,
    INVENTORY_FURNI_CATEGORY_FLOOR,
    INVENTORY_FURNI_CATEGORY_LANDSCAPE,
    INVENTORY_FURNI_CATEGORY_POSTER,
    INVENTORY_FURNI_CATEGORY_TRAX_SONG,
    INVENTORY_FURNI_CATEGORY_WALLPAPER,
    INVENTORY_FURNI_MAIN_FILTERS,
    INVENTORY_FURNI_SORTS,
    INVENTORY_RECYCLER_STATE_ACTIVE,
    InventoryFurniGroup,
    isInventoryFurniGroupWallItem,
    passInventoryFurniFilter,
    peekInventoryFurni,
    useInventoryFurniActions,
    useInventoryStore,
    useInventoryTradingActive,
} from '#base/context/inventory';
import { useRoom } from '#base/context/room';
import { useSoundStore } from '#base/context/sound';
import { useConfigBoolean, useConfigValue, useRawTranslation, useSystemStore, useTranslation } from '#base/context/system';
import { useAccountSafetyLocked } from '#base/context/user';
import { useWiredTradingStore } from '#base/context/wired-trading';
import { useClock } from '#base/hooks';
import { TemplateBindings, TemplateItem, TemplateWindow } from '#base/theme';
import { GetFriendlyTime, getFurnitureData } from '#base/utils';
import { LimitedItemPreviewOverlayView } from '#base/views/shared/LimitedItemPreviewOverlayView';

import { InventoryFurniPreview } from './InventoryFurniPreview';
import { findInventoryElement, inventoryGridPage, inventoryGridPageItems, InventoryPage, InventoryPageContext, inventoryPagePath, inventoryPageState, inventoryTemplateId, NO_INVENTORY_PAGE } from './inventoryPage';
import { DEFAULT_RENT_WARNING_SECONDS, inventoryFurniThumbBindings } from './inventoryThumbs';

/** The trade and recycle icons, by whether there are any to trade or recycle. */
const TRADE_ICON = 'habbo-window-manager-com-inventory_furni_trade_icon';
const NO_TRADE_ICON = 'habbo-window-manager-com-inventory_furni_no_trade_icon';
const RECYCLE_ICON = 'habbo-window-manager-com-inventory_furni_recycle_icon';
const NO_RECYCLE_ICON = 'habbo-window-manager-com-inventory_furni_no_recycle_icon';

/**
 * How often a started rent's time left is read again. Flash reads it every 200 ms, but its text
 * counts in whole seconds at the finest, and a read re-renders the page.
 */
const RENT_UPDATE_INTERVAL_MS = 1000;

/** The room layout papers' categories - wallpaper, floor and landscape - which a press on the preview does not place. */
const ROOM_LAYOUT_CATEGORIES = [ 2, 3, 4 ];

/** The pet products a pet in the room can take, which `use_btn` is offered for. */
const USE_PRODUCT_CATEGORIES: number[] = [ FurnitureSpecialType.PetSaddle, FurnitureSpecialType.PetCustomPart, FurnitureSpecialType.PetCustomPartShampoo, FurnitureSpecialType.PetShampoo, FurnitureSpecialType.MonsterplantRevival ];

/**
 * The texts the room layout papers are named by: `<key>.name` and `<key>.desc`, read in the active
 * language.
 */
const ROOM_LAYOUT_TEXT_KEYS: Record<number, string> = {
    [INVENTORY_FURNI_CATEGORY_WALLPAPER]: 'inventory.furni.item.wallpaper',
    [INVENTORY_FURNI_CATEGORY_FLOOR]: 'inventory.furni.item.floor',
    [INVENTORY_FURNI_CATEGORY_LANDSCAPE]: 'inventory.furni.item.landscape',
};

/** Picture paging is offered for any wall item type containing this. */
const EXTERNAL_IMAGE_TYPE = 'external_image_wallitem';

/** A field of the legacy string read as JSON; empty when it is not JSON. */
const getStuffDataJsonValue = (stuffData: IObjectData, key: string): string => {
    try {
        const value = (JSON.parse(stuffData.getLegacyString()) as Record<string, unknown>)[key];

        return ((typeof value === 'string') || (typeof value === 'number')) ? String(value) : '';
    } catch {
        return '';
    }
};

const page = (name?: string) => inventoryPagePath('furni', name);

export const useInventoryFurniPage = ({ active, templates }: InventoryPageContext): InventoryPage => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const { raw, textInLanguage, languageOf } = useRawTranslation();
    const groups = useInventoryStore(x => x.furniGroups);
    const selectedGroupId = useInventoryStore(x => x.furniSelectedGroupId);
    const selectedItemIndex = useInventoryStore(x => x.furniSelectedItemIndex);
    const listInitialized = useInventoryStore(x => x.furniListInitialized);
    const filterMain = useInventoryStore(x => x.furniFilterMain);
    const filterType = useInventoryStore(x => x.furniFilterType);
    const filterText = useInventoryStore(x => x.furniFilterText);
    const sort = useInventoryStore(x => x.furniSort);
    const userTradeActive = useInventoryStore(x => x.tradingActive);
    // A wired trade always may; a user trade only as `TradingOpen` told the own side.
    const ownUserCanTrade = useInventoryStore(x => x.tradingOwnUser.canTrade);
    const wiredTradeRunning = useWiredTradingStore(x => x.tradeRunning);
    // Either trade puts the page into its trading shape.
    const tradeRunning = useInventoryTradingActive();
    const requirement = useWiredTradingStore(x => x.tradeRequirement);
    const floorItems = useSystemStore(x => x.floorItems);
    const wallItems = useSystemStore(x => x.wallItems);
    const songInfoById = useSoundStore(x => x.songInfoById);
    const multiItemTrading = useConfigBoolean('multi.item.trading.enabled');
    // Without it a trade never hides the NFT furni.
    const web3TradeEnabled = useConfigBoolean('web3trade.enabled');
    const marketplaceEnabled = useInventoryStore(x => x.marketplaceConfiguration.isEnabled);
    const recyclerRunning = useInventoryStore(x => x.recyclerState === INVENTORY_RECYCLER_STATE_ACTIVE);
    const safetyLocked = useAccountSafetyLocked();
    const rentWarningSeconds = useConfigValue<number>('purchase.rent.warning_duration_seconds') ?? DEFAULT_RENT_WARNING_SECONDS;
    // Every room session is a private room.
    const inRoom = !!useRoom();
    const { selectFurniGroup, setFurniSelectedItemIndex, setFurniFilterMain, setFurniFilterType, setFurniFilterText, setFurniSort } = useInventoryFurniActions();
    // The `filter` box's caption, which the grid takes on Enter; a reset of the filters empties it.
    const [ filterCaption, setFilterCaption ] = useState(filterText);
    const [ appliedText, setAppliedText ] = useState(filterText);
    // The offer amount field's text.
    const [ offerCount, setOfferCount ] = useState('1');
    // The current page, and the page number the pointer is over.
    const [ currentPage, setCurrentPage ] = useState(0);
    const [ hoveredPage, setHoveredPage ] = useState(-1);
    // The thumb being held, so leaving it is a drag rather than a hover.
    const heldGroup = useRef<number>(-1);
    const selectedPeek = (() => {
        const group = groups.find(entry => entry.id === selectedGroupId);

        return group ? peekInventoryFurni(group) : undefined;
    })();
    const rentCounting = active && !!selectedPeek?.isRented && selectedPeek.hasRentPeriodStarted;

    if (appliedText !== filterText) {
        setAppliedText(filterText);
        setFilterCaption(filterText);
    }

    useEffect(() => {
        if (!active) return;

        checkFurniInventoryInitialization(send);
        checkMarketplaceInitialization(send);
    }, [ active, send ]);

    // A song disk is named by its song, which the session may not know yet.
    useEffect(() => {
        if (!active) return;

        for (const group of groups) {
            if (group.category !== INVENTORY_FURNI_CATEGORY_TRAX_SONG) continue;

            const songId = peekInventoryFurni(group)?.extra ?? 0;

            if ((songId > 0) && !songInfoById[songId]) requestSongInfoWithoutSamples(songId);
        }
    }, [ active, groups, songInfoById ]);

    // A started rent's time left counts down.
    useClock('epoch', RENT_UPDATE_INTERVAL_MS, rentCounting);

    if (!active) return NO_INVENTORY_PAGE;

    const showContent = listInitialized && (groups.length > 0);

    const getFurniData = (group: InventoryFurniGroup): IFurnitureData | undefined => getFurnitureData({ floorItems, wallItems }, group.typeId, isInventoryFurniGroupWallItem(group));

    /**
     * A room layout paper is named by its own texts and a poster by its poster id, both in the
     * active language; a song disk by its song's name and creator, both empty until the song's info
     * comes; anything else by its furni data.
     */
    const getGroupTexts = (group: InventoryFurniGroup): { name: string; nameLanguage: string | undefined; description: string } => {
        const item = peekInventoryFurni(group);

        if (!item) return { name: '', nameLanguage: undefined, description: '' };

        const layoutKey = ROOM_LAYOUT_TEXT_KEYS[group.category];

        if (layoutKey) return { name: textInLanguage(`${layoutKey}.name`), nameLanguage: languageOf(`${layoutKey}.name`), description: textInLanguage(`${layoutKey}.desc`) };

        if (group.category === INVENTORY_FURNI_CATEGORY_POSTER) {
            const posterId = item.stuffData.getLegacyString();

            return { name: textInLanguage(`poster_${posterId}_name`), nameLanguage: languageOf(`poster_${posterId}_name`), description: t(`poster_${posterId}_desc`) };
        }

        if (group.category === INVENTORY_FURNI_CATEGORY_TRAX_SONG) {
            const song = songInfoById[item.extra];

            return { name: song?.songName ?? '', nameLanguage: undefined, description: song?.creator ?? '' };
        }

        const furniData = getFurniData(group);

        return { name: furniData?.localizedName ?? '', nameLanguage: furniData?.nameLanguage, description: furniData?.description ?? '' };
    };

    // The groups that pass every filter, in the model's order.
    const passedGroups = groups.filter((group) => {
        const texts = getGroupTexts(group);

        if (!passInventoryFurniFilter(filterMain, filterType, filterText, { group, furniData: getFurniData(group), ...texts, chestName: getStuffDataChestName(group.stuffData) })) return false;

        const isNft = (getFurniData(group)?.className ?? '').indexOf('nft_') === 0;

        // A user trade hides NFT furni for as long as it runs.
        if (userTradeActive && web3TradeEnabled && isNft) return false;

        if (!wiredTradeRunning) return true;

        return !isNft && canOfferInventoryFurniToWiredTrade(requirement, group, getFurniData(group)?.className ?? '');
    });

    // The passed groups in the order `sort.options` names; a wired trade's grid keeps the model's
    // order.
    const shownGroups = ((sort === 'classic') || wiredTradeRunning)
        ? passedGroups
        : [ ...passedGroups ].sort((a, b) => compareInventoryFurniGroups(
                sort,
                { hasUnseenItems: a.hasUnseenItems, sequence: a.id, itemCount: a.items.length, name: getGroupTexts(a).name },
                { hasUnseenItems: b.hasUnseenItems, sequence: b.id, itemCount: b.items.length, name: getGroupTexts(b).name },
            ));

    // The page, kept within the pages there are.
    const { pageCount, shownPage, pageItems: pageGroups } = inventoryGridPage(shownGroups, currentPage);

    const selectedGroup = groups.find(group => group.id === selectedGroupId);
    const selectedItem = selectedGroup ? peekInventoryFurni(selectedGroup) : undefined;
    const selectedFurniData = selectedGroup ? getFurniData(selectedGroup) : undefined;
    const selectedTexts = selectedGroup ? getGroupTexts(selectedGroup) : { name: '', description: '' };
    // The item `nextItemButton` paged to, else `peek`.
    const previewItem = selectedGroup ? getInventoryFurniSelectedItem(selectedGroup, selectedItemIndex) : undefined;
    const previewWallType = previewItem?.isWallItem ? GetRoomContentLoader().getFurnitureWallNameForTypeId(previewItem.typeId) : '';
    const isExternalImage = previewWallType.indexOf(EXTERNAL_IMAGE_TYPE) !== -1;

    // Into the recycler while it runs, into the trade while one runs, else placed in the room.
    const onCurrentAction = () => {
        if (recyclerRunning) recycleSelectedInventoryFurni();
        else if (tradeRunning) offerSelectedFurniToTrade(send, 1);
        else requestSelectedFurniPlacement(send, true);
    };

    const thumbTemplate = templates[inventoryTemplateId('inventory_thumb_xml')];
    const thumbs: TemplateItem[] = thumbTemplate
        ? pageGroups.map(group => ({
                key: String(group.id),
                from: thumbTemplate,
                bindings: {
                    ...inventoryFurniThumbBindings(group, { selected: group.id === selectedGroupId, unseen: group.hasUnseenItems, showRecyclable: recyclerRunning, rentWarningSeconds }),
                    '': {
                        onPointerDown: () => {
                            selectFurniGroup(group.id);
                            heldGroup.current = group.id;
                        },
                        onPointerUp: () => {
                            heldGroup.current = -1;
                            cancelInventoryFurniInMover();
                        },
                        // Dragging off a held thumb takes the furni into the room, unless a trade is
                        // open.
                        onPointerOut: () => {
                            if ((heldGroup.current !== group.id) || tradeRunning) return;

                            if (requestSelectedFurniPlacement(send, true)) heldGroup.current = -1;
                        },
                        onPointerTap: () => {
                            heldGroup.current = -1;
                        },
                        onDoubleClick: () => onCurrentAction(),
                    },
                },
            }))
        : [];

    const pageItems = inventoryGridPageItems(findInventoryElement(templates, page('item_grid_pages'))?.children[0], {
        count: pageCount,
        current: shownPage,
        hovered: hoveredPage,
        onPage: setCurrentPage,
        onHover: (index, over) => setHoveredPage(current => (over ? index : ((current === index) ? -1 : current))),
    });

    const applyFilterText = (text: string) => {
        setFilterCaption(text);
        setFurniFilterText(text);
    };

    const hasSelection = !!selectedGroup && !!selectedItem;
    const notRentedInRoom = !!selectedItem && !(selectedItem.isRented && (selectedItem.flatId > -1));
    const canExtendRent = !!selectedItem?.isRented && notRentedInRoom && !!selectedFurniData?.rentCouldBeUsedForBuyout;
    const canBuyRentedItem = !!selectedItem?.isRented && notRentedInRoom && !!selectedFurniData?.purchaseCouldBeUsedForBuyout;
    const canSell = hasSelection && marketplaceEnabled && selectedItem.sellable && !safetyLocked && !tradeRunning && !(selectedFurniData?.isExternalImage ?? false);
    const canOffer = hasSelection && (wiredTradeRunning || ownUserCanTrade) && (getInventoryFurniUnlockedCount(selectedGroup) > 0) && selectedItem.tradeable;
    const canUse = hasSelection && inRoom && USE_PRODUCT_CATEGORIES.includes(selectedItem.category);

    // Opens the rent window for the selected item's strip id.
    const onRent = (isBuyout: boolean) => {
        if (selectedItem && selectedFurniData) openRentConfirmationWindow(send, selectedFurniData, isBuyout, -1, selectedItem.id);
    };

    // Offers the field's value, at least 1, and then shows it in the field.
    const onOffer = () => {
        const count = Math.max(1, parseInt(offerCount, 10) || 0);
        const caption = offerSelectedFurniToTrade(send, count);

        setOfferCount(String(caption ?? count));
    };

    /** Placed, unless a trade is open. */
    const onPlace = () => {
        if (!tradeRunning) requestSelectedFurniPlacement(send);
    };

    const buttons: [ name: string, shown: boolean, bindings: TemplateBindings ][] = [
        [ 'placeinroom_btn', !tradeRunning && notRentedInRoom, { '': { disabled: !(hasSelection && inRoom), onPointerTap: onPlace } } ],
        [ 'extendrent_btn', !tradeRunning && canExtendRent, { '': { onPointerTap: () => onRent(false) } } ],
        [ 'buyrenteditem_btn', !tradeRunning && canBuyRentedItem, { '': { onPointerTap: () => onRent(true) } } ],
        [ 'goto_room_btn', !tradeRunning && !!selectedItem && (selectedItem.flatId > -1), { '': { onPointerTap: () => selectedItem && goToRoom(send, selectedItem.flatId) } } ],
        // The pet product menu over the pets it suits.
        [ 'use_btn', canUse, { '': { onPointerTap: () => selectedItem && showInventoryUseProductSelection(selectedItem.ref, selectedItem.typeId) } } ],
        [ 'offertotrade_cnt', tradeRunning && multiItemTrading, { '': { caption: offerCount, onChange: setOfferCount, disabled: !canOffer } } ],
        [ 'offertotrade_btn', tradeRunning, { '': { disabled: !canOffer, onPointerTap: onOffer } } ],
        [ 'sell_btn', canSell, { '': { onPointerTap: () => requestSelectedFurniSelling(send) } } ],
    ];

    // The rarity or the chest's name, then a rented item's time left once its period has started,
    // and its whole period before.
    const stuffData = previewItem?.stuffData;
    const rentText = selectedItem?.isRented
        ? t(selectedItem.hasRentPeriodStarted ? 'inventory.rent.expiration' : 'inventory.rent.inactive', '', { time: GetFriendlyTime(t, getInventoryFurniSecondsToExpiration(selectedItem)) })
        : undefined;
    const extraText = rentText ?? ((!stuffData)
        ? ''
        : (stuffData.rarityLevel >= 0)
                ? (((stuffData instanceof MapDataType) && (stuffData.getValue('rarity') !== undefined)) ? t('inventory.rarity', '', { rarity: String(stuffData.rarityLevel) }) : '')
                : (getStuffDataChestName(stuffData) ? t('inventory.chest_name', '', { chest_name: getStuffDataChestName(stuffData) }) : ''));

    const previewItems: TemplateItem[] = [
        { key: 'furni_name', from: page('furni_name'), bindings: { '': { caption: hasSelection ? selectedTexts.name : '' } } },
        {
            key: 'furni_description',
            from: page('furni_description'),
            bindings: { '': { caption: hasSelection ? ((previewItem && (previewWallType === EXTERNAL_IMAGE_TYPE)) ? getStuffDataJsonValue(previewItem.stuffData, 'm') : selectedTexts.description) : '' } },
        },
        { key: 'furni_extra', from: page('furni_extra'), bindings: { '': { caption: extraText, visible: extraText !== '' } } },
        { key: 'spacer', from: page('spacer') },
        ...(hasSelection ? buttons.filter(([ , shown ]) => shown).map(([ name, , bindings ]) => ({ key: name, from: page(name), bindings })) : []),
    ];

    const tradeableCount = selectedGroup ? getInventoryFurniTradeableCount(selectedGroup) : 0;
    const recyclableCount = selectedGroup ? getInventoryFurniRecyclableCount(selectedGroup) : 0;
    const unique = !!stuffData && (stuffData.uniqueNumber > 0);
    const rare = !!stuffData && (stuffData.rarityLevel >= 0);

    return {
        state: inventoryPageState(listInitialized, groups.length),
        bindings: {
            [page('options_container')]: { visible: showContent },
            [page('grid_container')]: { visible: showContent },
            [page('preview_container')]: { visible: showContent },

            // Enter applies the box; Escape and the clear button empty it.
            [page('filter')]: {
                caption: filterCaption,
                onChange: setFilterCaption,
                onEnter: () => setFurniFilterText(filterCaption),
                onKeyDown: (key) => {
                    if (key === 'Escape') applyFilterText('');
                },
            },
            [page('clear_filter_button')]: { visible: filterCaption.length > 0, onPointerTap: () => applyFilterText('') },
            // The ids name their own texts.
            [page('filter.options')]: {
                options: INVENTORY_FURNI_MAIN_FILTERS.map(id => t(`inventory.furni.filter.main.${id}`)),
                selection: INVENTORY_FURNI_MAIN_FILTERS.indexOf(filterMain),
                onSelect: index => setFurniFilterMain(INVENTORY_FURNI_MAIN_FILTERS[index]),
            },
            [page('placement.options')]: {
                options: getInventoryFurniTypeFilters(filterMain).map(id => t(`inventory.furni.filter.type.${id}`)),
                selection: Math.max(0, getInventoryFurniTypeFilters(filterMain).indexOf(filterType)),
                onSelect: index => setFurniFilterType(getInventoryFurniTypeFilters(filterMain)[index]),
            },

            // The texts are `inventory.sort.<id>` in the active language, with English where the
            // hotel has none. The selection is kept as the language changes.
            [page('sort.options')]: {
                options: INVENTORY_FURNI_SORTS.map(([ id, text ]) => raw(`inventory.sort.${id}`, text)),
                selection: Math.max(0, INVENTORY_FURNI_SORTS.findIndex(([ id ]) => id === sort)),
                onSelect: index => setFurniSort(INVENTORY_FURNI_SORTS[index][0]),
            },

            [page('item_grid')]: { items: thumbs },
            [page('item_grid_pages')]: { visible: pageCount > 1, items: pageItems },
            [page('items.shown')]: { visible: false },

            [page('furni_preview_widget')]: {
                visible: hasSelection,
                children: selectedGroup && (
                    <InventoryFurniPreview
                        key={selectedGroup.id}
                        group={selectedGroup}
                        item={previewItem}
                        layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
                    />
                ),
            },
            // A press places anything but a room layout paper; a click places too.
            [page('furni_preview_region')]: {
                onPointerDown: () => {
                    if (selectedGroup && !ROOM_LAYOUT_CATEGORIES.includes(selectedGroup.category)) onPlace();
                },
                onPointerTap: onPlace,
            },
            [page('nextItemButton')]: {
                visible: hasSelection && isExternalImage,
                onPointerTap: () => selectedGroup && setFurniSelectedItemIndex(getNextInventoryFurniItemIndex(selectedGroup, selectedItemIndex)),
            },
            [page('viewItemButton')]: {
                visible: hasSelection && isExternalImage,
                onPointerTap: () => previewItem && showInventoryUseProductSelection(previewItem.ref, previewItem.typeId, previewItem.id),
            },

            [page('tradeable_info_region')]: { tooltip: hasSelection ? t((tradeableCount > 0) ? 'inventory.furni.preview.tradeable_amount' : 'inventory.furni.preview.not_tradeable') : undefined },
            [page('tradeable_icon')]: { asset: hasSelection ? ((tradeableCount > 0) ? TRADE_ICON : NO_TRADE_ICON) : '' },
            [page('tradeable_number')]: { visible: tradeableCount > 0, caption: String(tradeableCount) },
            [page('recyclable_info_region')]: { tooltip: hasSelection ? t((recyclableCount > 0) ? 'inventory.furni.preview.recyclable_amount' : 'inventory.furni.preview.not_recyclable') : undefined },
            [page('recyclable_icon')]: { asset: hasSelection ? ((recyclableCount > 0) ? RECYCLE_ICON : NO_RECYCLE_ICON) : '' },
            [page('recyclable_number')]: { visible: recyclableCount > 0, caption: String(recyclableCount) },

            [page('unique_limited_item_overlay_widget')]: unique && stuffData
                ? {
                        visible: true,
                        children: (
                            <LimitedItemPreviewOverlayView
                                serialNumber={stuffData.uniqueNumber}
                                seriesSize={stuffData.uniqueSeries}
                            />
                        ),
                    }
                : { visible: false },
            [page('rarity_item_overlay_widget')]: rare && stuffData
                ? {
                        visible: true,
                        children: (
                            <TemplateWindow
                                id="habbo-window-manager-com/rarity_item_overlay_preview_xml"
                                bindings={{ level: { caption: String(stuffData.rarityLevel) } }}
                            />
                        ),
                    }
                : { visible: false },

            [page('preview_element_list')]: { items: previewItems },
        },
    };
};
