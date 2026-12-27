// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { FlatControllerParser } from './Data/FlatControllerParser';
import { IFlatController } from './Data/IFlatController';

export type FlatControllerAddedEventMessageType = {
    roomId: number;
    controller: IFlatController;
};

export class FlatControllerAddedEventMessage implements IIncomingPacket<FlatControllerAddedEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): FlatControllerAddedEventMessageType {
        return {
            roomId: wrapper.readInt(),
            controller: FlatControllerParser(wrapper),
        };
    }
}
