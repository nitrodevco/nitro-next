// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type RequestSpamWallPostItMessageType = {
    itemId: number;
    location: string;
};

export class RequestSpamWallPostItMessage implements IIncomingPacket<RequestSpamWallPostItMessageType> {
    public parse(wrapper: IMessageDataWrapper): RequestSpamWallPostItMessageType {
        const packet: RequestSpamWallPostItMessageType = {
            itemId: wrapper.readInt(),
            location: wrapper.readString(),
        };

        return packet;
    }
}
