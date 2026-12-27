import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPetData, PetDataParser } from '../Data/PetDataParser';

export type PetRespectNotificationEventMessageType = {
    respect: number;
    petOwnerId: number;
    /** The `PetData`: id, name, figure (with its breed), level and rarity - and no room, which is always `null`. */
    petData: IPetData;
    petId: number;
    /** Monster plants (type 16) get "treated" rather than respected - the Flash `isTreat()`. */
    isTreat: boolean;
};

/**
 * The pet's room is not in this packet, whatever the session announced; a server still sending it
 * leaves those values unread at the end of the packet. The chat bubble needs the id (to find the pet
 * in the room) and the type (treat or respect).
 */
export class PetRespectNotificationEventMessage implements IIncomingPacket<PetRespectNotificationEventMessageType> {
    private static readonly MONSTER_PLANT_TYPE_ID = 16;

    public parse(wrapper: IMessageDataWrapper): PetRespectNotificationEventMessageType {
        const respect = wrapper.readInt();
        const petOwnerId = wrapper.readInt();
        const petData = PetDataParser(wrapper, { includesRoom: false });

        return {
            respect,
            petOwnerId,
            petData,
            petId: petData.id,
            isTreat: (petData.figureData.typeId === PetRespectNotificationEventMessage.MONSTER_PLANT_TYPE_ID),
        };
    }
}
