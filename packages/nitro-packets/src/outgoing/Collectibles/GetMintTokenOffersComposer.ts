// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The mint token packs on sale. */
export type GetMintTokenOffersComposerType = object;

export class GetMintTokenOffersComposer implements IOutgoingPacket<GetMintTokenOffersComposerType> {
    public constructor(private params: GetMintTokenOffersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
