/**
 * Which furni the teleport relink takes, and how its dialog lists them.
 *
 * Pure: the user and the floor furni table are passed in.
 */
import { IFurnitureData, IRoomObject, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

/** One entry of the dialog's menu, after its first "select" entry. */
export interface TeleportRelinkTarget {
    id: number;
    label: string;
}

/**
 * The name a floor furni is listed under when the user may relink it, `null` otherwise. It has to be
 * the user's own and its furnidata has to say `canrelink`. The name is the furni's localized one, or
 * its class name when that is empty.
 */
export const relinkableTeleportName = (object: IRoomObject | null | undefined, userId: number, floorItems: Record<number, IFurnitureData>): string | null => {
    if (!object || (object.model.getValue<number>(RoomObjectVariableEnum.FurnitureOwnerId) !== userId)) return null;

    const typeId = object.model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId);
    const furniData = (typeId === undefined) ? undefined : floorItems[typeId];

    return furniData?.canRelink ? (furniData.localizedName || furniData.className) : null;
};

/**
 * Every other floor furni of the room the user may relink, in the room's order, each as `<name>
 * (<x>, <y>) #<id>`.
 */
export const teleportRelinkTargets = (objects: readonly IRoomObject[], sourceId: number, userId: number, floorItems: Record<number, IFurnitureData>): TeleportRelinkTarget[] => {
    const targets: TeleportRelinkTarget[] = [];

    for (const object of objects) {
        if (object.id === sourceId) continue;

        const name = relinkableTeleportName(object, userId, floorItems);

        if (name === null) continue;

        const location = object.location;
        const place = location ? ` (${location.x}, ${location.y})` : '';

        targets.push({ id: object.id, label: `${name}${place} #${object.id}` });
    }

    return targets;
};
