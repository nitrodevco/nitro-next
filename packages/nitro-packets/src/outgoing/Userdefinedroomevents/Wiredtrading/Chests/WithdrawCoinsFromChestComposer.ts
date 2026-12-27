// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WithdrawCoinsFromChestComposerType = {
    chestId: number;
    amount: number;
};

export class WithdrawCoinsFromChestComposer implements IOutgoingPacket<WithdrawCoinsFromChestComposerType> {
    public constructor(private params: WithdrawCoinsFromChestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
            this.params.amount,
        ];
    }
}
