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
     * sends it only to a client that announced `pet_inventory_locations`, and only in the inventory's
     * packets (not the respect notification's, from build 128); `null` otherwise.
     */
    room: IPetDataRoom | null;
}

/** Build 128's second argument to `PetData`. */
export interface PetDataParserOptions {
    /**
     * `includesRoom`, true by default: the packet carries the room after the rarity level. Build 128's
     * `PetRespectNotificationParser` is the one that passes false - its pet has no room.
     */
    includesRoom?: boolean;
}

/** Build 116's `PetData`: the room id after the rarity level, and the room's texts unless it is -1. */
const PetDataRoomParser = (wrapper: IMessageDataWrapper): IPetDataRoom | null => {
    const id = wrapper.readInt();

    if (id === -1) return null;

    return { id, name: wrapper.readString(), description: wrapper.readString() };
};

/**
 * `PetData`: the room is read only where the packet carries it (`includesRoom`) and the server sends
 * it (`pet_inventory_locations`).
 */
export const PetDataParser = (wrapper: IMessageDataWrapper, { includesRoom = true }: PetDataParserOptions = {}): IPetData => ({
    id: wrapper.readInt(),
    name: wrapper.readString(),
    figureData: PetFigureDataParser(wrapper),
    level: wrapper.readInt(),
    rarityLevel: wrapper.readInt(),
    room: (includesRoom && hasClientCapability(ClientCapability.PetInventoryLocations)) ? PetDataRoomParser(wrapper) : null,
});
