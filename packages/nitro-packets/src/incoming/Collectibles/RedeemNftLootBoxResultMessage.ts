// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to opening an NFT reward box: `resultCode` 0 success, 1 failure, 2 the box is not in
 * the user's Collector wallet.
 */
export type RedeemNftLootBoxResultMessageType = {
    resultCode: number;
};

export class RedeemNftLootBoxResultMessage implements IIncomingPacket<RedeemNftLootBoxResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): RedeemNftLootBoxResultMessageType {
        return { resultCode: wrapper.readShort() };
    }
}
