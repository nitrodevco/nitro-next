// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseStrings } from '@nitrodevco/nitro-api';

export type GetCustomFilterResultMessageType = {
    /** Every word the account already filters. */
    words: string[];
};

export class GetCustomFilterResultMessage implements IIncomingPacket<GetCustomFilterResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): GetCustomFilterResultMessageType {
        const words = ParseStrings(wrapper);

        return { words };
    }
}
