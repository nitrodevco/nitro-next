// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_e44b19`: what became of a `WiredUiInputComposer`.
 * The header is the port's own (7775).
 */
export type WiredUiInputResultMessageType = {
    furniId: number;
    requestId: number;
    input: string;
    /** 0 accepted; 1 and 2 not. */
    result: number;
    value: string;
};

export class WiredUiInputResultMessage implements IIncomingPacket<WiredUiInputResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiInputResultMessageType {
        return {
            furniId: wrapper.readInt(),
            requestId: wrapper.readInt(),
            input: wrapper.readString(),
            result: wrapper.readInt(),
            value: wrapper.readString(),
        };
    }
}
