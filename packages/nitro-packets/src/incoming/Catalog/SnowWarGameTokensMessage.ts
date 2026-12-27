// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ISnowWarGameTokenOffer, SnowWarGameTokenOfferParser } from '../Data/SnowWarGameTokenOfferParser';

export type SnowWarGameTokensMessageType = {
    offers: ISnowWarGameTokenOffer[];
};

/** The answer to `GetSnowWarGameTokensOfferComposer`. */
export class SnowWarGameTokensMessage implements IIncomingPacket<SnowWarGameTokensMessageType> {
    public parse(wrapper: IMessageDataWrapper): SnowWarGameTokensMessageType {
        const packet: SnowWarGameTokensMessageType = {
            offers: [],
        };

        let count = wrapper.readInt();

        while (count > 0) {
            packet.offers.push(SnowWarGameTokenOfferParser(wrapper));
            count--;
        }

        return packet;
    }
}
