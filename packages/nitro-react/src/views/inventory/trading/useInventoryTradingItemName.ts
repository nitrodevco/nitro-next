/**
 * `TradingView.thumbEventProc`'s name for an offered furni, which its popup shows: the furni's own,
 * a poster's by its id, and an ecotron box's with the day it was made.
 */
import { INVENTORY_FURNI_CATEGORY_ECOTRON_BOX, INVENTORY_FURNI_CATEGORY_POSTER, InventoryFurniGroup, isInventoryFurniGroupWallItem, peekInventoryFurni } from '#base/context/inventory';
import { useSystemStore, useTranslation } from '#base/context/system';
import { getFurnitureData } from '#base/utils';

export const useInventoryTradingItemName = () => {
    const t = useTranslation();
    const floorItems = useSystemStore(x => x.floorItems);
    const wallItems = useSystemStore(x => x.wallItems);

    return (group: InventoryFurniGroup): string => {
        const item = peekInventoryFurni(group);

        if (group.category === INVENTORY_FURNI_CATEGORY_POSTER) return t(`poster_${item?.stuffData.getLegacyString() ?? ''}_name`);

        const name = getFurnitureData({ floorItems, wallItems }, group.typeId, isInventoryFurniGroupWallItem(group))?.localizedName ?? '';

        if ((group.category === INVENTORY_FURNI_CATEGORY_ECOTRON_BOX) && item?.creationDate) return `${name} ${item.creationDate.toLocaleDateString()}`;

        return name;
    };
};
