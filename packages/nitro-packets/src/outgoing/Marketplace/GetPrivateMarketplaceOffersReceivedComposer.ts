// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownClass_fa52e2`: the private offers made to the user, asked for when the "Private
 * for me" page opens or is refreshed (`UnknownClass_7924a9.request("received")`). Answered by
 * `PrivateMarketplaceOffersReceivedMessage`. The header is the port's own (7741).
 */
export type GetPrivateMarketplaceOffersReceivedComposerType = object;

export class GetPrivateMarketplaceOffersReceivedComposer implements IOutgoingPacket<GetPrivateMarketplaceOffersReceivedComposerType> {
    public constructor(private params: GetPrivateMarketplaceOffersReceivedComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
