import { IRoomObject, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

/**
 * `RoomDesktop.isOwnerOfFurniture`: whether the furni's `furniture_owner_id` is the user. From
 * build 136 a user id that is not above 0 owns nothing.
 */
export const isFurnitureOwnedBy = (object: IRoomObject | null | undefined, userId: number): boolean =>
    (userId > 0) && !!object && (object.model.getValue<number>(RoomObjectVariableEnum.FurnitureOwnerId) === userId);
