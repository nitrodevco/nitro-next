// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type IsUserPartOfCompetitionMessageType = {
    /** Whether the user has a room entered in the competition. */
    isPartOf: boolean;
    /** The entered room's id. */
    targetId: number;
};

/** The answer to `GetIsUserPartOfCompetitionMessageComposer`. */
export class IsUserPartOfCompetitionMessage implements IIncomingPacket<IsUserPartOfCompetitionMessageType> {
    public parse(wrapper: IMessageDataWrapper): IsUserPartOfCompetitionMessageType {
        const packet: IsUserPartOfCompetitionMessageType = {
            isPartOf: wrapper.readBoolean(),
            targetId: wrapper.readInt(),
        };

        return packet;
    }
}
