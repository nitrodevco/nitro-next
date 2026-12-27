// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ITargetedOfferData, TargetedOfferDataParser } from './Data/TargetedOfferDataParser';

export type TargetedOfferEventMessageType = {
    data: ITargetedOfferData;
};

export class TargetedOfferEventMessage implements IIncomingPacket<TargetedOfferEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): TargetedOfferEventMessageType {
        return { data: TargetedOfferDataParser(wrapper) };
    }
}
