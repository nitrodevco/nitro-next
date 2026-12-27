import { GetObjectDataForFlags, IRoomObject, ObjectDataFlagsEnum, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

/**
 * A key for the picture `RoomEngine.getRoomObjectImage` draws of a furni: its type, colour index,
 * extras, stuff data (a recolorable's colour and state) and its badge once loaded. Furni with one
 * key look the same, and a changed key means drawing again. Legacy data is left out, as Flash draws
 * without it (`furniture_data_format` 0).
 *
 * The key is of the data's contents, since `Room.updateFurnitureColor` writes into the map the model
 * has.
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
