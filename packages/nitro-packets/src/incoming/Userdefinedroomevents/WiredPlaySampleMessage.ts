// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** A wired plays a sound machine sample. The header is the port's own (7782). */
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
