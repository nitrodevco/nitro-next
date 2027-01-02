import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Take every open own offer back. */
export type CancelAllMarketplaceOffersComposerType = object;

export class CancelAllMarketplaceOffersComposer implements IOutgoingPacket<CancelAllMarketplaceOffersComposerType> {
    public constructor(private params: CancelAllMarketplaceOffersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
