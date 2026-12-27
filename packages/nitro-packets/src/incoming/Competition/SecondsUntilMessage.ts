// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The answer to `GetSecondsUntilMessageComposer`, keyed by the time string asked about. */
export type SecondsUntilMessageType = {
    timeStr: string;
    secondsUntil: number;
};

export class SecondsUntilMessage implements IIncomingPacket<SecondsUntilMessageType> {
    public parse(wrapper: IMessageDataWrapper): SecondsUntilMessageType {
        return {
            timeStr: wrapper.readString(),
            secondsUntil: wrapper.readInt(),
        };
    }
}
