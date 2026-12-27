// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type FlatControllerRemovedEventMessageType = {
    roomId: number;
    userId: number;
};

export class FlatControllerRemovedEventMessage implements IIncomingPacket<FlatControllerRemovedEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): FlatControllerRemovedEventMessageType {
        return {
            roomId: wrapper.readInt(),
            userId: wrapper.readInt(),
        };
    }
}
