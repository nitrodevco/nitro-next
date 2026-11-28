// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_40c76e` (parser `ObfClass_m1c`), the answer to
 * `RelinkTeleportComposer`: a short, zero when the two teleports were linked. The relink dialog
 * (`UnknownClass_0f9d2a.onResult`) is its one listener. The header is the port's own (7710).
 */
export type TeleportRelinkResultMessageType = {
    result: number;
    /** `ObfClass_m1c.success`: `result === 0`. */
    success: boolean;
};

export class TeleportRelinkResultMessage implements IIncomingPacket<TeleportRelinkResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): TeleportRelinkResultMessageType {
        const result = wrapper.readShort();

        return { result, success: result === 0 };
    }
}
