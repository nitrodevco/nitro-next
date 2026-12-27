// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type ClaimProductResultMessageType = {
    claimId: string;
    /** Picks the `claim_product.result.<result>` text. */
    result: number;
};

/** The answer to `ClaimProductComposer`. */
export class ClaimProductResultMessage implements IIncomingPacket<ClaimProductResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): ClaimProductResultMessageType {
        const claimId = wrapper.readString();
        const result = wrapper.readInt();

        return { claimId, result };
    }
}
