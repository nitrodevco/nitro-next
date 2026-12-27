/**
 * An item's furniture data by type id, from the floor or wall table. Pure: the tables come in as
 * `FurnitureDataLookup`, which the system store's state is.
 */
import { FurnitureTypeEnum, IFurnitureData } from '@nitrodevco/nitro-api';

export interface FurnitureDataLookup {
    readonly floorItems: Record<number, IFurnitureData>;
    readonly wallItems: Record<number, IFurnitureData>;
}

export const getFurnitureData = (lookup: FurnitureDataLookup, typeId: number, isWallItem: boolean): IFurnitureData | undefined => (isWallItem ? lookup.wallItems : lookup.floorItems)[typeId];

/** Wall furni that change a room plane instead of hanging on the wall. */
export const ROOM_PLANE_CLASS_NAMES: readonly string[] = [ 'wallpaper', 'floor', 'landscape' ];

/** The wall item's class name when it is one of `ROOM_PLANE_CLASS_NAMES`. */
export const getRoomPlaneClassName = (lookup: FurnitureDataLookup, typeId: number): string | undefined => {
    const className = lookup.wallItems[typeId]?.className;

    return ((className !== undefined) && ROOM_PLANE_CLASS_NAMES.includes(className)) ? className : undefined;
};

/** Each table's items by class name, in id order, built once per table. */
const byNameCache = new WeakMap<Record<number, IFurnitureData>, Map<string, IFurnitureData>>();

const firstByName = (items: Record<number, IFurnitureData>, className: string): IFurnitureData | undefined => {
    let byName = byNameCache.get(items);

    if (!byName) {
        byName = new Map();

        for (const item of Object.values(items)) {
            if (!byName.has(item.className)) byName.set(item.className, item);
        }

        byNameCache.set(items, byName);
    }

    return byName.get(className);
};

/** The first floor item of the class (the name without its `*N` colour). */
export const getFloorItemDataByName = (lookup: FurnitureDataLookup, className: string): IFurnitureData | undefined => firstByName(lookup.floorItems, className);

export const getWallItemDataByName = (lookup: FurnitureDataLookup, className: string): IFurnitureData | undefined => firstByName(lookup.wallItems, className);

/** `"s"` is a floor item, `"i"` a wall item; anything else has no furniture data. */
export const getFurnitureDataForProductType = (lookup: FurnitureDataLookup, productType: string, typeId: number): IFurnitureData | undefined => {
    if (productType === String(FurnitureTypeEnum.Floor)) return lookup.floorItems[typeId];
    if (productType === String(FurnitureTypeEnum.Wall)) return lookup.wallItems[typeId];

    return undefined;
};
