import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { RECYCLER_SLOT_CATEGORY_FLOOR, RECYCLER_SLOT_CATEGORY_WALL } from '#base/commands';

/**
 * `getFurniImageResult` (`RecyclerCatalogWidget`'s and `CatalogObjectMover`'s): a floor item's icon,
 * or a wall item's with its extra; nothing for any other category.
 */
export const getRecyclerItemIconUrl = (category: number, typeId: number, extra: string): string => {
    const engine = GetRoomEngine();

    if (category === RECYCLER_SLOT_CATEGORY_FLOOR) return engine.getFurnitureFloorIconUrl(typeId) ?? '';
    if (category === RECYCLER_SLOT_CATEGORY_WALL) return engine.getFurnitureWallIconUrl(typeId, extra || undefined) ?? '';

    return '';
};
