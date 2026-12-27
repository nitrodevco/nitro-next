// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { ClubOfferDataParser, IClubOfferData } from './Data/ClubOfferDataParser';

/**
 * The club offers, then the `source` the request named (`requestSource`), which `onHabboClubOffers`
 * filters on.
 */
export type HabboClubOffersMessageType = {
    offers: IClubOfferData[];
    source: number;
};

export class HabboClubOffersMessage implements IIncomingPacket<HabboClubOffersMessageType> {
    public parse(wrapper: IMessageDataWrapper): HabboClubOffersMessageType {
        const offers = ParseArray(wrapper, ClubOfferDataParser);
        const source = wrapper.readInt();

        return { offers, source };
    }
}
