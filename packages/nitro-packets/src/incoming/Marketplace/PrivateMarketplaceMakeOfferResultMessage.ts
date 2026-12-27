// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to `MakePrivateMarketplaceOfferComposer` (paired by the registry's order): 1 for
 * success and anything else the `inventory.marketplace.result.<n>` text. The inventory ends the
 * offer with it as with the public one. The header is the port's own (7740).
 */
export type PrivateMarketplaceMakeOfferResultMessageType = {
    result: number;
};

export class PrivateMarketplaceMakeOfferResultMessage implements IIncomingPacket<PrivateMarketplaceMakeOfferResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceMakeOfferResultMessageType {
        return { result: wrapper.readInt() };
    }
}
