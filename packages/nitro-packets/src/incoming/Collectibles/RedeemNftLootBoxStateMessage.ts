// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { CollectibleBaseItemParser, ICollectibleBaseItem } from '../Data/CollectibleBaseItemParser';

/**
 * An NFT reward box opening in the room: `state` 0 when it starts, 1 when it has finished; who
 * opened it, and what it gave.
 */
export type RedeemNftLootBoxStateMessageType = {
    state: number;
    openerAvatarId: number;
    reward: ICollectibleBaseItem;
};

export class RedeemNftLootBoxStateMessage implements IIncomingPacket<RedeemNftLootBoxStateMessageType> {
    public parse(wrapper: IMessageDataWrapper): RedeemNftLootBoxStateMessageType {
        const state = wrapper.readShort();
        const openerAvatarId = wrapper.readInt();
        const reward = CollectibleBaseItemParser(wrapper);

        return { state, openerAvatarId, reward };
    }
}
