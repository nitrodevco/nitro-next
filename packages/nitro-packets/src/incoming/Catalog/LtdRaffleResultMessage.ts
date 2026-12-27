// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** How a limited edition raffle ended. */
export type LtdRaffleResultMessageType = {
    /** The furni class name of the limited item raffled. */
    className: string;
    /** 0 is a win; 1-3 are three ways of losing. */
    resultCode: number;
};

export class LtdRaffleResultMessage implements IIncomingPacket<LtdRaffleResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): LtdRaffleResultMessageType {
        return {
            className: wrapper.readString(),
            resultCode: wrapper.readByte(),
        };
    }
}
