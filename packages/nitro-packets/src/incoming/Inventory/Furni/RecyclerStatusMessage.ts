import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type RecyclerStatusMessageType = {
    recyclerStatus: number;
    recyclerTimeoutSeconds: number;
};

export class RecyclerStatusMessage implements IIncomingPacket<RecyclerStatusMessageType> {
    public parse(wrapper: IMessageDataWrapper): RecyclerStatusMessageType {
        const recyclerStatus = wrapper.readInt();
        const recyclerTimeoutSeconds = wrapper.readInt();

        return { recyclerStatus, recyclerTimeoutSeconds };
    }
}
