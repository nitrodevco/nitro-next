// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket } from '@nitrodevco/nitro-api';

export type WiredTradeCompletedMessageType = object;

/** The wired trade went through. The message carries nothing. */
export class WiredTradeCompletedMessage implements IIncomingPacket<WiredTradeCompletedMessageType> {
    public parse(): WiredTradeCompletedMessageType {
        return {};
    }
}
