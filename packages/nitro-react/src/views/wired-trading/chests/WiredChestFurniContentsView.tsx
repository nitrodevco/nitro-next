/**
 * The furni chest's contents, drawn from its Flash template `furni_chest_contents_xml`
 * (`FurniChestView`): the grid of grouped items on the left, the selected item's name, picture and
 * withdraw row on the right.
 *
 * - The grid keeps the store's order. An item's count shows from two up. A limited item gets the
 *   serial plaque, not animated; a rare one the rarity flag. The first group is selected whenever
 *   nothing is.
 * - From 31 groups up the search bar shows and the grid moves 28px down; Enter filters by every
 *   space-separated word of the text, Escape or the clear button clears.
 * - Without a selection the placeholder picture shows and withdraw is disabled; with one, withdraw
 *   follows `canWithdraw`. `view_logs_by_furni_btn` is invisible in the layout and nothing shows it
 *   (its handler is empty in Flash).
 */
import type { IChestItemType, IChestStorage } from '@nitrodevco/nitro-api';
import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';
import { useState } from 'react';

import { withdrawWiredChestItems } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useWiredTradingStore } from '#base/context/wired-trading';
import { useFurnitureImageTexture, useWiredChestItemFurniData, useWiredChestItemIconUrl, useWiredChestItemName, useWiredChestItemNameResolver } from '#base/hooks';
import { TemplateItem, TemplateWindow, TemplateWindows, ThemeImage } from '#base/theme';
import { WiredChestItemGroup } from '#base/utils';
import { LimitedItemGridOverlayView } from '#base/views/shared/LimitedItemGridOverlayView';
import { RarityItemGridOverlayView } from '#base/views/shared/RarityItemGridOverlayView';

/** The search bar shows from this many groups. */
const SEARCH_THRESHOLD = 31;
const GRID_OFFSET_SEARCH = 28;
const NOT_HOVERED_COLOR = 13355979;
const HOVERED_COLOR = 14079702;
/** The special type that shows the rarity flag. */
const RARE_SPECIAL_TYPE = 19;

export const WIRED_FURNI_CHEST_WIDTH = 458;
export const WIRED_FURNI_CHEST_HEIGHT = 264;

/** The furni's icon, unscaled in the middle. */
export const ChestItemIcon = ({ itemType }: { itemType: IChestItemType }) => {
    const iconUrl = useWiredChestItemIconUrl(itemType);

    if (iconUrl === '') return null;

    return (
        <ThemeImage
            src={iconUrl}
            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
            layout={{ position: 'absolute', left: -3, top: 0, width: 46, height: 40 }}
        />
    );
};

/** The furni at 64 facing 90 degrees, unscaled in the middle. */
const ChestItemPreview = ({ itemType }: { itemType: IChestItemType }) => {
    const furniData = useWiredChestItemFurniData(itemType);
    // A poster is drawn as its own `poster<id>`, the id being the legacy poster id in the item's
    // data.
    const className = (furniData && itemType.isWallItem) ? GetRoomContentLoader().getFurnitureWallNameForTypeId(itemType.typeId, itemType.legacyPosterId || undefined) : furniData?.className;
    const { texture } = useFurnitureImageTexture(className, furniData?.colorIndex ?? 0, 2, RoomGeometryScaleType.ZoomedIn, 0);

    if (!texture) return null;

    return (
        <ThemeImage
            texture={texture}
            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
            layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
        />
    );
};

/** With the search bar up, the grid starts below it. */
const arrangeWithSearch = ({ find }: TemplateWindows) => {
    const grid = find('grid_items');

    if (!grid) return;

    grid.setY(grid.y + GRID_OFFSET_SEARCH);
    grid.setHeight(grid.height - GRID_OFFSET_SEARCH);
};

const groupItem = (group: WiredChestItemGroup, active: boolean, hovered: boolean, select: () => void, hover: (over: boolean) => void): TemplateItem => {
    const sample: IChestStorage = group.storages[0];
    const count = group.storages.length;
    const unique = (sample.stuffData.uniqueNumber > 0);
    const rare = (sample.specialType === RARE_SPECIAL_TYPE);
    const plaque = unique && (
        <LimitedItemGridOverlayView
            serialNumber={sample.stuffData.uniqueNumber}
            animated={false}
        />
    );

    return {
        key: String(group.key),
        from: 'furni_template',
        bindings: {
            '': {
                onPointerTap: select,
                onPointerOver: () => hover(true),
                onPointerOut: () => hover(false),
            },
            border: { color: hovered ? HOVERED_COLOR : NOT_HOVERED_COLOR },
            unique_item_background_bitmap: { visible: unique },
            unique_item_overlay_container: { visible: unique, children: plaque },
            rarity_item_overlay_container: { visible: rare, children: rare && <RarityItemGridOverlayView rarityLevel={sample.stuffData.rarityLevel} /> },
            furni_icon: { children: <ChestItemIcon itemType={sample.type} /> },
            number_container: { visible: count > 1 },
            furni_quantity: { caption: String(count), setCaptionAfterBuild: true },
            outline_focus: { visible: active },
        },
    };
};

export interface WiredChestFurniContentsViewProps {
    chestId: number;
    canWithdraw: boolean;
}

export const WiredChestFurniContentsView = ({ chestId, canWithdraw }: WiredChestFurniContentsViewProps) => {
    const { send } = useWebSocketContext();
    const groups = useWiredTradingStore(x => x.chestItemGroups.groups);
    const [ selectedKey, setSelectedKey ] = useState<number | undefined>(undefined);
    const [ hoveredKey, setHoveredKey ] = useState<number | undefined>(undefined);
    const [ searchText, setSearchText ] = useState('');
    const [ appliedSearch, setAppliedSearch ] = useState('');
    const [ withdrawAmount, setWithdrawAmount ] = useState('1');
    const nameOf = useWiredChestItemNameResolver();

    // A selection that left the chest falls to the first cell.
    const selected = groups.find(group => group.key === selectedKey);

    if (!selected && groups.length && (selectedKey !== groups[0].key)) setSelectedKey(groups[0].key);

    const showSearch = (groups.length >= SEARCH_THRESHOLD);

    // The search is cleared whenever the bar comes or goes.
    const [ searchShownFor, setSearchShownFor ] = useState(showSearch);

    if (searchShownFor !== showSearch) {
        setSearchShownFor(showSearch);
        setSearchText('');
        setAppliedSearch('');
    }

    const words = (appliedSearch.length > 0) ? appliedSearch.toLowerCase().split(' ') : null;
    const shown = words
        ? groups.filter((group) => {
                const name = nameOf(group.storages[0].type, group.storages[0].specialType).toLowerCase();

                return words.every(word => name.indexOf(word) !== -1);
            })
        : groups;

    const clearSearch = () => {
        setSearchText('');
        setAppliedSearch('');
    };

    const sample = selected?.storages[0];
    const name = useWiredChestItemName(sample?.type, sample?.specialType ?? 0);

    const onWithdraw = () => {
        const amount = parseInt(withdrawAmount, 10);

        if (Number.isNaN(amount) || !selected) return;

        withdrawWiredChestItems(send, chestId, selected.storages[0].type, amount);
    };

    return (
        <TemplateWindow
            id="habbo-user-defined-room-events-com/furni_chest_contents_xml"
            arrange={showSearch ? arrangeWithSearch : undefined}
            bindings={{
                search_border: { visible: showSearch },
                search_placeholder: { visible: searchText.length === 0 },
                search_input: {
                    caption: searchText,
                    onChange: setSearchText,
                    onKeyDown: (key) => {
                        if (key === 'Enter') {
                            if (appliedSearch !== searchText) setAppliedSearch(searchText);
                        } else if (key === 'Escape') {
                            clearSearch();
                        }
                    },
                },
                clear_search_button: { visible: searchText.length > 0, onPointerTap: clearSearch },
                no_items_text: { visible: shown.length === 0 },
                grid_items: {
                    items: shown.map(group => groupItem(
                        group,
                        group.key === selected?.key,
                        group.key === hoveredKey,
                        () => setSelectedKey(group.key),
                        over => setHoveredKey(current => (over ? group.key : ((current === group.key) ? undefined : current))),
                    )),
                },
                furni_name: { caption: sample ? name : '' },
                preview_image: { children: sample && <ChestItemPreview itemType={sample.type} /> },
                placeholder_preview_image: { visible: !sample },
                withdraw_input: {
                    caption: withdrawAmount,
                    restrict: '0-9',
                    onChange: setWithdrawAmount,
                    onEnter: onWithdraw,
                },
                withdraw_btn: { disabled: !sample || !canWithdraw, onPointerTap: onWithdraw },
            }}
        />
    );
};
