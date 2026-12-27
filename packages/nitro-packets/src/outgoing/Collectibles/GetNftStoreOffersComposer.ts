// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The collectibles shop's offers. */
export type GetNftStoreOffersComposerType = object;

export class GetNftStoreOffersComposer implements IOutgoingPacket<GetNftStoreOffersComposerType> {
    public constructor(private params: GetNftStoreOffersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
