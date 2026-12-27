import { GetObjectDataForFlags, IRoomObject, ObjectDataFlagsEnum, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

/**
 * Names the picture `RoomEngine.getRoomObjectImage` draws of a furni in the room: its type, colour
 * index, extras and stuff data, which hold a recolorable's colour and state, and the badge it shows
 * (a badge case, a guild furni), once that has loaded. Two furni of one key
 * look the same, and a furni whose key changed has to be drawn again. Legacy data is left out, as
 * Flash draws the furni without it (`furniture_data_format` 0).
 *
 * The key is of the data's contents: `Room.updateFurnitureColor` writes into the map the model has.
 */
export const getFurnitureImageKey = ({ type, model }: Pick<IRoomObject, 'type' | 'model'>): string => {
    const dataFormat = model.getValue<ObjectDataFlagsEnum>(RoomObjectVariableEnum.FurnitureDataFormat);
    const stuffData = (dataFormat === ObjectDataFlagsEnum.Legacy) ? undefined : GetObjectDataForFlags(dataFormat);

    stuffData?.initializeFromRoomObjectModel(model);

    return JSON.stringify([
        type,
        model.getValue<number>(RoomObjectVariableEnum.FurnitureColor),
        model.getValue<number>(RoomObjectVariableEnum.FurnitureExtras),
        stuffData,
        model.getValue<string>(RoomObjectVariableEnum.FurnitureBadgeAssetName),
        model.getValue<string>(RoomObjectVariableEnum.FurnitureGuildCustomizedAssetName),
    ]);
};
