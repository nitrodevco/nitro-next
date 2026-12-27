// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to `PurchaseNameChangeComposer`: the result (1 success, 2 invalid name, 3 name in use,
 * 4 name reserved, 5 not allowed, 6 no Habbo Club, 9 banned), then a name when bytes remain, which
 * the client never reads. The header is the port's own (7732).
 */
export type PaidNameChangeResultMessageType = {
    result: number;
    name: string;
};

export class PaidNameChangeResultMessage implements IIncomingPacket<PaidNameChangeResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PaidNameChangeResultMessageType {
        const result = wrapper.readShort();

        return {
            result,
            name: wrapper.bytesAvailable ? wrapper.readString() : '',
        };
    }
}
