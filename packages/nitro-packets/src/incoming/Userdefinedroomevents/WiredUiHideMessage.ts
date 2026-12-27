// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** Takes a wired window down. The header is the port's own (7774). */
export type WiredUiHideMessageType = {
    furniId: number;
};

export class WiredUiHideMessage implements IIncomingPacket<WiredUiHideMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiHideMessageType {
        return {
            furniId: wrapper.readInt(),
        };
    }
}
