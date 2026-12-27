// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type BlockListMessageType = {
    userIds: number[];
};

export class BlockListMessage implements IIncomingPacket<BlockListMessageType> {
    public parse(wrapper: IMessageDataWrapper): BlockListMessageType {
        const userIds: number[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            userIds.push(wrapper.readInt());

            count--;
        }

        return { userIds };
    }
}
