// Body filled by hand from build 128's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 128's `UnknownRoomAdPurchaseInitiatedComposer_07fca8` (2411 in that build's registry), named
 * by the matcher after an empty composer it resembles: every open private offer the user made taken
 * back, once confirmed (`UnknownClass_7924a9.unk_494a9e("all")`, from `recall_all_button`) - those
 * outside the list's search too. Answered by `PrivateMarketplaceCancelResultMessage`, with every
 * offer it took back. The header is the port's own (7745).
 */
export type RecallAllPrivateMarketplaceOffersComposerType = object;

export class RecallAllPrivateMarketplaceOffersComposer implements IOutgoingPacket<RecallAllPrivateMarketplaceOffersComposerType> {
    public constructor(private params: RecallAllPrivateMarketplaceOffersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
