// Body filled by hand: the packet sync must not replace it.
import { IChestItemType, IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WithdrawItemsFromChestComposerType = {
    chestId: number;
    type: IChestItemType;
    amount: number;
};

/** A furni type goes out as wall flag, type id, legacy poster id. */
export class WithdrawItemsFromChestComposer implements IOutgoingPacket<WithdrawItemsFromChestComposerType> {
    public constructor(private params: WithdrawItemsFromChestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
            this.params.type.isWallItem,
            this.params.type.typeId,
            this.params.type.legacyPosterId,
            this.params.amount,
        ];
    }
}
