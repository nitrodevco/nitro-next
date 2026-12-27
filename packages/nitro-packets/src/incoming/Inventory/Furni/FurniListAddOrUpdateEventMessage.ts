// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { FurniListAddOrUpdateFurniParser } from './Data/FurniListAddOrUpdateFurniParser';
import { IFurniListAddOrUpdateFurni } from './Data/IFurniListAddOrUpdateFurni';

export type FurniListAddOrUpdateEventMessageType = {
    furni: IFurniListAddOrUpdateFurni[];
};

export class FurniListAddOrUpdateEventMessage implements IIncomingPacket<FurniListAddOrUpdateEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): FurniListAddOrUpdateEventMessageType {
        return { furni: ParseArray(wrapper, FurniListAddOrUpdateFurniParser) };
    }
}
