// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The private offers the user made, asked for when the "My private offers" page opens or is
 * refreshed. Answered by `PrivateMarketplaceOffersSentMessage`. The header is the port's own (7742).
 */
export type GetPrivateMarketplaceOffersSentComposerType = object;

export class GetPrivateMarketplaceOffersSentComposer implements IOutgoingPacket<GetPrivateMarketplaceOffersSentComposerType> {
    public constructor(private params: GetPrivateMarketplaceOffersSentComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
