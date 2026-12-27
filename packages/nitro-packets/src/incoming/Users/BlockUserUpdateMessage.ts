// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type BlockUserUpdateMessageType = {
    /** 1 blocked, 2 unblocked. */
    result: number;
    userId: number;
};

export class BlockUserUpdateMessage implements IIncomingPacket<BlockUserUpdateMessageType> {
    public parse(wrapper: IMessageDataWrapper): BlockUserUpdateMessageType {
        return { result: wrapper.readInt(), userId: wrapper.readInt() };
    }
}
