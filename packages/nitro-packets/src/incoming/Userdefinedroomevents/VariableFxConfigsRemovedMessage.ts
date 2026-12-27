// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseInts } from '@nitrodevco/nitro-api';

export type VariableFxConfigsRemovedMessageType = {
    configIds: number[];
};

export class VariableFxConfigsRemovedMessage implements IIncomingPacket<VariableFxConfigsRemovedMessageType> {
    public parse(wrapper: IMessageDataWrapper): VariableFxConfigsRemovedMessageType {
        const packet: VariableFxConfigsRemovedMessageType = {
            configIds: ParseInts(wrapper),
        };

        return packet;
    }
}
