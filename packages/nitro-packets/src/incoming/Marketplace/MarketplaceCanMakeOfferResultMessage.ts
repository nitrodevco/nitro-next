import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type MarketplaceCanMakeOfferResultMessageType = {
    resultCode: number;
    tokenCount: number;
};

export class MarketplaceCanMakeOfferResultMessage implements IIncomingPacket<MarketplaceCanMakeOfferResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): MarketplaceCanMakeOfferResultMessageType {
        const resultCode = wrapper.readInt();
        const tokenCount = wrapper.readInt();

        return { resultCode, tokenCount };
    }
}
