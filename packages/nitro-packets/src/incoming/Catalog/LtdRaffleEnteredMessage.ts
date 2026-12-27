// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The purchase of a limited edition item went into its raffle. */
export type LtdRaffleEnteredMessageType = {
    /** The furni class name of the limited item raffled. */
    className: string;
};

export class LtdRaffleEnteredMessage implements IIncomingPacket<LtdRaffleEnteredMessageType> {
    public parse(wrapper: IMessageDataWrapper): LtdRaffleEnteredMessageType {
        return {
            className: wrapper.readString(),
        };
    }
}
