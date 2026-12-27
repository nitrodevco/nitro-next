// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Every open private offer the user made taken back, once confirmed, including those outside the
 * list's search. Answered by `PrivateMarketplaceCancelResultMessage`, with every offer it took back.
 * The header is the port's own (7745).
 */
export type RecallAllPrivateMarketplaceOffersComposerType = object;

export class RecallAllPrivateMarketplaceOffersComposer implements IOutgoingPacket<RecallAllPrivateMarketplaceOffersComposerType> {
    public constructor(private params: RecallAllPrivateMarketplaceOffersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
