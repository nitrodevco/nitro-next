// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The answer to buying a collectibles shop offer: `result` 0 is success, 1 a purchase error. */
export type NftStorePurchaseMessageType = {
    result: number;
};

export class NftStorePurchaseMessage implements IIncomingPacket<NftStorePurchaseMessageType> {
    public parse(wrapper: IMessageDataWrapper): NftStorePurchaseMessageType {
        return { result: wrapper.readShort() };
    }
}
