// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

export type AuthenticationOKMessageType = {
    accountId: number;
    /** What the server would like the client to open after login. */
    suggestedLoginActions: number[];
    identityId: number;
};

export class AuthenticationOKMessage implements IIncomingPacket<AuthenticationOKMessageType> {
    public parse(wrapper: IMessageDataWrapper): AuthenticationOKMessageType {
        const packet: AuthenticationOKMessageType = {
            accountId: wrapper.readInt(),
            suggestedLoginActions: ParseArray(wrapper, wrapper => wrapper.readShort()),
            identityId: wrapper.readInt(),
        };

        return packet;
    }
}
