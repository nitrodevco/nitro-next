import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type RecyclerFinishedMessageType = {
    recyclerFinishedStatus: number;
    prizeId: number;
};

export class RecyclerFinishedMessage implements IIncomingPacket<RecyclerFinishedMessageType> {
    public parse(wrapper: IMessageDataWrapper): RecyclerFinishedMessageType {
        const recyclerFinishedStatus = wrapper.readInt();
        const prizeId = wrapper.readInt();

        return { recyclerFinishedStatus, prizeId };
    }
}
