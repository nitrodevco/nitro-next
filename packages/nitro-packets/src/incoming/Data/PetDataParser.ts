// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ClientCapability, hasClientCapability } from '../../ClientCapabilities';
import { IPetFigureData, PetFigureDataParser } from './PetFigureDataParser';

/** The room a pet of the inventory stands in. */
export interface IPetDataRoom {
    id: number;
    name: string;
    description: string;
}

/** One pet of the pet inventory, as the list and the "added" packet both carry it. */
export interface IPetData {
    id: number;
    name: string;
    figureData: IPetFigureData;
    level: number;
    rarityLevel: number;
    /**
     * `null` while the pet is in the inventory (a room id of -1). The server sends the room only to
     * a client that announced `pet_inventory_locations`, and only in the inventory's packets (not
     * the respect notification's); `null` otherwise.
     */
    room: IPetDataRoom | null;
}

export interface PetDataParserOptions {
    /**
     * True by default: the packet carries the room after the rarity level.
     * `PetRespectNotificationParser` is the one that passes false, as its pet has no room.
     */
    includesRoom?: boolean;
}

/** The room id after the rarity level, and the room's texts unless it is -1. */
const PetDataRoomParser = (wrapper: IMessageDataWrapper): IPetDataRoom | null => {
    const id = wrapper.readInt();

    if (id === -1) return null;

    return { id, name: wrapper.readString(), description: wrapper.readString() };
};

/**
 * The room is read only where the packet carries it (`includesRoom`) and the server sends it
 * (`pet_inventory_locations`).
 */
export const PetDataParser = (wrapper: IMessageDataWrapper, { includesRoom = true }: PetDataParserOptions = {}): IPetData => ({
    id: wrapper.readInt(),
    name: wrapper.readString(),
    figureData: PetFigureDataParser(wrapper),
    level: wrapper.readInt(),
    rarityLevel: wrapper.readInt(),
    room: (includesRoom && hasClientCapability(ClientCapability.PetInventoryLocations)) ? PetDataRoomParser(wrapper) : null,
});
