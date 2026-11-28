// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_bc111b` (parser `UnknownClass_23c776`), the answer to
 * `PurchaseNameChangeComposer`: the result (its controller's `bre`: 1 success, 2 invalid name, 3
 * name in use, 4 name reserved, 5 not allowed, 6 no Habbo Club, 9 banned), then a name when bytes
 * remain - which the client never reads. Its one listener is the paid name change controller
 * (`UnknownClass_865deb`). The header is the port's own (7732).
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
