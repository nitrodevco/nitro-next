// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type OpenChestMessageType = {
    chestId: number;
};

export class OpenChestMessage implements IIncomingPacket<OpenChestMessageType> {
    public parse(wrapper: IMessageDataWrapper): OpenChestMessageType {
        const packet: OpenChestMessageType = {
            chestId: wrapper.readInt(),
        };

        return packet;
    }
}
