// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket } from '@nitrodevco/nitro-api';

/** The packet carries no fields: its arrival is the whole message. */
export type MiniMailNewMessageType = object;

export class MiniMailNewMessage implements IIncomingPacket<MiniMailNewMessageType> {
    public parse(): MiniMailNewMessageType {
        return {};
    }
}
