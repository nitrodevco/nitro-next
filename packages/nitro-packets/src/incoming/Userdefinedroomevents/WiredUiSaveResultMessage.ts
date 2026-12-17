// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_e99e4c`: the answer to `SaveWiredUiComposer`.
 * The header is the port's own (7772).
 */
export type WiredUiSaveResultMessageType = {
    furniId: number;
    /** 0 saved, else `wired.ui.error.<n>`. */
    errorCode: number;
};

export class WiredUiSaveResultMessage implements IIncomingPacket<WiredUiSaveResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiSaveResultMessageType {
        return {
            furniId: wrapper.readInt(),
            errorCode: wrapper.readInt(),
        };
    }
}
