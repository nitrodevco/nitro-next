// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { HotLookInfoParser, IHotLookInfo } from '../Data/HotLookInfoParser';

export type HotLooksMessageType = {
    hotLooks: IHotLookInfo[];
};

/** A count, then each look's gender and figure. */
export class HotLooksMessage implements IIncomingPacket<HotLooksMessageType> {
    public parse(wrapper: IMessageDataWrapper): HotLooksMessageType {
        const hotLooks: IHotLookInfo[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            hotLooks.push(HotLookInfoParser(wrapper));

            count--;
        }

        return { hotLooks };
    }
}
