// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ClubOfferExtendDataParser, IClubOfferExtendData } from './Data/ClubOfferDataParser';

/** One `ClubOfferExtendData`. */
export type HabboClubExtendOfferMessageType = {
    offer: IClubOfferExtendData;
};

export class HabboClubExtendOfferMessage implements IIncomingPacket<HabboClubExtendOfferMessageType> {
    public parse(wrapper: IMessageDataWrapper): HabboClubExtendOfferMessageType {
        return {
            offer: ClubOfferExtendDataParser(wrapper),
        };
    }
}
