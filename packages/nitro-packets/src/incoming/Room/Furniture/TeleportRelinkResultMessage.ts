// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to `RelinkTeleportComposer`: a short, zero when the two teleports were linked. The
 * header is the port's own (7710).
 */
export type TeleportRelinkResultMessageType = {
    result: number;
    success: boolean;
};

export class TeleportRelinkResultMessage implements IIncomingPacket<TeleportRelinkResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): TeleportRelinkResultMessageType {
        const result = wrapper.readShort();

        return { result, success: result === 0 };
    }
}
