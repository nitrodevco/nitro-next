// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetSnowWarGameTokensOfferComposerType = object;

/** Sent when the offers are not known yet. */
export class GetSnowWarGameTokensOfferComposer implements IOutgoingPacket<GetSnowWarGameTokensOfferComposerType> {
    public constructor(private params: GetSnowWarGameTokensOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
