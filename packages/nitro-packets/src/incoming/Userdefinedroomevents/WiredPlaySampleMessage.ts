// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_df7a80`: a wired plays a sound machine sample.
 * The header is the port's own (7782).
 */
export type WiredPlaySampleMessageType = {
    roomId: number;
    sampleId: number;
};

export class WiredPlaySampleMessage implements IIncomingPacket<WiredPlaySampleMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredPlaySampleMessageType {
        return {
            roomId: wrapper.readInt(),
            sampleId: wrapper.readInt(),
        };
    }
}
