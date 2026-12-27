// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The private offers made to the user, asked for when the "Private for me" page opens or is
 * refreshed. Answered by `PrivateMarketplaceOffersReceivedMessage`. The header is the port's own
 * (7741).
 */
export type GetPrivateMarketplaceOffersReceivedComposerType = object;

export class GetPrivateMarketplaceOffersReceivedComposer implements IOutgoingPacket<GetPrivateMarketplaceOffersReceivedComposerType> {
    public constructor(private params: GetPrivateMarketplaceOffersReceivedComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
