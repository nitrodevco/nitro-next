// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type QuestionAnsweredEventMessageType = {
    /** Who answered - the room shows their answer over their head. */
    userId: number;
    /** The choice value they picked; the in-room quiz only ever sends "0" or "1". */
    value: string;
    /** The running tally so far, keyed by choice value. */
    answerCounts: Record<string, number>;
};

export class QuestionAnsweredEventMessage implements IIncomingPacket<QuestionAnsweredEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): QuestionAnsweredEventMessageType {
        const packet: QuestionAnsweredEventMessageType = {
            userId: wrapper.readInt(),
            value: wrapper.readString(),
            answerCounts: {},
        };

        let count = wrapper.readInt();

        while (count > 0) {
            const key = wrapper.readString();

            packet.answerCounts[key] = wrapper.readInt();

            count--;
        }

        return packet;
    }
}
