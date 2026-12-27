import { IRoomObject, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

/** Whether the furni's `furniture_owner_id` is the user. A user id of 0 or less owns nothing. */
export const isFurnitureOwnedBy = (object: IRoomObject | null | undefined, userId: number): boolean =>
    (userId > 0) && !!object && (object.model.getValue<number>(RoomObjectVariableEnum.FurnitureOwnerId) === userId);
