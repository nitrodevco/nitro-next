// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type HasClaimedProductResponseMessageType = {
    claimId: string;
    hasClaimed: boolean;
};

/** The answer to `HasClaimedProductComposer`. */
export class HasClaimedProductResponseMessage implements IIncomingPacket<HasClaimedProductResponseMessageType> {
    public parse(wrapper: IMessageDataWrapper): HasClaimedProductResponseMessageType {
        const claimId = wrapper.readString();
        const hasClaimed = wrapper.readBoolean();

        return { claimId, hasClaimed };
    }
}
