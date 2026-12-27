// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { HallOfFameEntryDataParser, IHallOfFameEntryData } from '../Data/HallOfFameEntryDataParser';

/** The goal's code and its leaders, in rank order. */
export interface ICommunityGoalHallOfFameData {
    goalCode: string;
    hof: IHallOfFameEntryData[];
}

export type CommunityGoalHallOfFameMessageType = {
    data: ICommunityGoalHallOfFameData;
};

export class CommunityGoalHallOfFameMessage implements IIncomingPacket<CommunityGoalHallOfFameMessageType> {
    public parse(wrapper: IMessageDataWrapper): CommunityGoalHallOfFameMessageType {
        const goalCode = wrapper.readString();
        const hof: IHallOfFameEntryData[] = [];
        let count = wrapper.readInt();

        while (count-- > 0) hof.push(HallOfFameEntryDataParser(wrapper));

        return { data: { goalCode, hof } };
    }
}
