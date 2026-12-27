// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type HasClaimedProductComposerType = {
    /** The `special_items.<key>.free_claim` id asked about. */
    claimId: string;
};

export class HasClaimedProductComposer implements IOutgoingPacket<HasClaimedProductComposerType> {
    public constructor(private params: HasClaimedProductComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.claimId,
        ];
    }
}
