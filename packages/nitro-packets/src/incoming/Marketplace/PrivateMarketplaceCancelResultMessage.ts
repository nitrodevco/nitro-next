// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper, ParseInts } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_ea60d3`, whose parser (`_obf/EU/ObfClass_a1o`) reads as the
 * public recall-all result does (`MarketplaceCancelAllOffersResultMessage`): the answer to
 * `CancelPrivateMarketplaceOfferComposer`, and to build 128's `RecallAllPrivateMarketplaceOffersComposer`
 * - the offers it is for, then whether they were taken back (`UnknownClass_7924a9.onCancelResult`).
 * The header is the port's own (7744).
 */
export type PrivateMarketplaceCancelResultMessageType = {
    offerIds: number[];
    success: boolean;
};

export class PrivateMarketplaceCancelResultMessage implements IIncomingPacket<PrivateMarketplaceCancelResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceCancelResultMessageType {
        const offerIds = ParseInts(wrapper);
        const success = wrapper.readBoolean();

        return { offerIds, success };
    }
}
