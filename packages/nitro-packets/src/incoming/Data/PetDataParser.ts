// Body filled by hand from D:\Habbo\packet-tool\out - the generator has no preserve step, so re-apply after a regeneration.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ClientCapability, hasClientCapability } from '../../ClientCapabilities';
import { IPetFigureData, PetFigureDataParser } from './PetFigureDataParser';

/** Build 116's `PetData.room`: the room a pet of the inventory stands in. */
export interface IPetDataRoom {
    id: number;
    name: string;
    description: string;
}

/** Flash `PetData`: one pet of the pet inventory, as the list and the "added" packet both carry it. */
export interface IPetData {
    id: number;
    name: string;
    figureData: IPetFigureData;
    level: number;
    rarityLevel: number;
    /**
     * Build 116's room of the pet, `null` while it is in the inventory (a room id of -1). The server
     * sends it only to a client that announced `pet_inventory_locations`; `null` otherwise.
     */
    room: IPetDataRoom | null;
}

/** Build 116's `PetData`: the room id after the rarity level, and the room's texts unless it is -1. */
const PetDataRoomParser = (wrapper: IMessageDataWrapper): IPetDataRoom | null => {
    const id = wrapper.readInt();

    if (id === -1) return null;

    return { id, name: wrapper.readString(), description: wrapper.readString() };
};

export const PetDataParser = (wrapper: IMessageDataWrapper): IPetData => ({
    id: wrapper.readInt(),
    name: wrapper.readString(),
    figureData: PetFigureDataParser(wrapper),
    level: wrapper.readInt(),
    rarityLevel: wrapper.readInt(),
    room: hasClientCapability(ClientCapability.PetInventoryLocations) ? PetDataRoomParser(wrapper) : null,
});
