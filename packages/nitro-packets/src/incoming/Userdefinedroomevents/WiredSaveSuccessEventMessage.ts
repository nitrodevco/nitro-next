// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket } from '@nitrodevco/nitro-api';

export type WiredSaveSuccessEventMessageType = object;

/** The wired box was saved. Empty on purpose: the message carries nothing. */
export class WiredSaveSuccessEventMessage implements IIncomingPacket<WiredSaveSuccessEventMessageType> {
    public parse(): WiredSaveSuccessEventMessageType {
        return {};
    }
}
