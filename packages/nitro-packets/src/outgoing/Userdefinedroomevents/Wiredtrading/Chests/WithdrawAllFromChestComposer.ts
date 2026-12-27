// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WithdrawAllFromChestComposerType = {
    chestId: number;
};

export class WithdrawAllFromChestComposer implements IOutgoingPacket<WithdrawAllFromChestComposerType> {
    public constructor(private params: WithdrawAllFromChestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
        ];
    }
}
