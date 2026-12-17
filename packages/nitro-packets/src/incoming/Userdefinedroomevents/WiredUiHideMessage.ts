// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_a22388`: takes a wired window down.
 * The header is the port's own (7774).
 */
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
