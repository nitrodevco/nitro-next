// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to `GetCurrentTimingCodeComposer`: the schedule that was asked about, echoed back so
 * the asker can tell its own answer apart, and the code that schedule has reached now (empty before
 * its first entry).
 */
export type CurrentTimingCodeMessageType = {
    schedulingStr: string;
    code: string;
};

export class CurrentTimingCodeMessage implements IIncomingPacket<CurrentTimingCodeMessageType> {
    public parse(wrapper: IMessageDataWrapper): CurrentTimingCodeMessageType {
        return {
            schedulingStr: wrapper.readString(),
            code: wrapper.readString(),
        };
    }
}
