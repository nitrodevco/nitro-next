// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AreaHideMessageDataParser, IAreaHideMessageData } from '../../Data/AreaHideMessageDataParser';

export type AreaHideMessageType = {
    areaHideMessageData: IAreaHideMessageData;
};

export class AreaHideMessage implements IIncomingPacket<AreaHideMessageType> {
    public parse(wrapper: IMessageDataWrapper): AreaHideMessageType {
        return { areaHideMessageData: AreaHideMessageDataParser(wrapper) };
    }
}
