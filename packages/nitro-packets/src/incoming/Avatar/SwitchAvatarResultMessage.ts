// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to `SwitchAvatarComposer`: with the status `OK`, `value` is the ticket to log in as
 * that avatar with. The header is the port's own (7792).
 */
export type SwitchAvatarResultMessageType = {
    requestId: number;
    status: string;
    value: string;
};

export class SwitchAvatarResultMessage implements IIncomingPacket<SwitchAvatarResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): SwitchAvatarResultMessageType {
        return {
            requestId: wrapper.readInt(),
            status: wrapper.readString(),
            value: wrapper.readString(),
        };
    }
}
