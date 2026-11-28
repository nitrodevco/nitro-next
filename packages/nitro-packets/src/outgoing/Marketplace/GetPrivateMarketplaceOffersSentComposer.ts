// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownClass_ce3748`, which extends the received list's request: the private offers
 * the user made, asked for when the "My private offers" page opens or is refreshed
 * (`UnknownClass_7924a9.request("sent")`). Answered by `PrivateMarketplaceOffersSentMessage`. The
 * header is the port's own (7742).
 */
export type GetPrivateMarketplaceOffersSentComposerType = object;

export class GetPrivateMarketplaceOffersSentComposer implements IOutgoingPacket<GetPrivateMarketplaceOffersSentComposerType> {
    public constructor(private params: GetPrivateMarketplaceOffersSentComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
