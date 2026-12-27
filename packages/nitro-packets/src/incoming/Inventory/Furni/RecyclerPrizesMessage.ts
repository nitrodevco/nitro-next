// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { IPrizeLevelMessageData } from './Data/IPrizeLevelMessageData';
import { PrizeLevelMessageDataParser } from './Data/PrizeLevelMessageDataParser';

/** The recycler's prize table, one entry per level. */
export type RecyclerPrizesMessageType = {
    prizeLevels: IPrizeLevelMessageData[];
};

export class RecyclerPrizesMessage implements IIncomingPacket<RecyclerPrizesMessageType> {
    public parse(wrapper: IMessageDataWrapper): RecyclerPrizesMessageType {
        const prizeLevels = ParseArray(wrapper, PrizeLevelMessageDataParser);

        return { prizeLevels };
    }
}
